import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  BookOpen, 
  Search, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  Play, 
  Pause, 
  Info, 
  TrendingUp, 
  Award, 
  Activity, 
  ArrowRight,
  Sparkles,
  Map,
  X,
  Zap,
  Globe,
  Share2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const CommunityNetwork = () => {
  const { user } = useAuth();
  const canvasRef = useRef(null);
  
  // Data States
  const [nodes, setNodes] = useState([]);
  const [links, setLinks] = useState([]);
  const [highlights, setHighlights] = useState(null);
  const [flowStats, setFlowStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Interactive View States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [nodeTypeFilter, setNodeTypeFilter] = useState('all'); // 'all', 'user', 'skill'
  
  // Physics & Control States
  const [isPlaying, setIsPlaying] = useState(true);
  const [showHubsGlow, setShowHubsGlow] = useState(true);
  const [isFlowVisualized, setIsFlowVisualized] = useState(true); // Default true for striking first impression!
  const [showAiMatchEdges, setShowAiMatchEdges] = useState(true);
  
  // Zoom & Pan transformation state
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 0.85 });
  
  // Drag and Panning references
  const isPanningRef = useRef(false);
  const startPanRef = useRef({ x: 0, y: 0 });
  const draggedNodeRef = useRef(null);
  const transformRef = useRef({ x: 0, y: 0, k: 0.85 });
  
  // Image cache mapping
  const imageCache = useRef({});

  // Synchronize transform ref with transform state for rendering loops
  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  // 1. Fetch graph data
  useEffect(() => {
    const fetchGraphData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('skillchain_token');
        const res = await fetch(`${API_BASE_URL}/graph/data`, {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          }
        });
        
        if (!res.ok) throw new Error('Could not pull graph topology.');
        const data = await res.json();
        
        // Setup initial position in circular cluster
        const initializedNodes = data.nodes.map((node, i) => {
          const angle = (i / data.nodes.length) * 2 * Math.PI;
          const radius = 160 + Math.random() * 140;
          return {
            ...node,
            x: Math.cos(angle) * radius,
            y: Math.sin(angle) * radius,
            vx: 0,
            vy: 0,
            fx: null,
            fy: null
          };
        });

        setNodes(initializedNodes);
        setLinks(data.links);
        setHighlights(data.highlights);
        setFlowStats(data.flowStats);
        
        // Preload user images for seamless canvas patterns
        initializedNodes.forEach(n => {
          if (n.type === 'user' && n.profilePhoto) {
            const img = new Image();
            img.src = n.profilePhoto;
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              imageCache.current[n.id] = img;
            };
          }
        });
        
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to fetch MERN network topology.');
      } finally {
        setLoading(false);
      }
    };

    fetchGraphData();
  }, []);

  // 2. Physics & Render loop
  useEffect(() => {
    if (loading || error || nodes.length === 0) return;

    let animId;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // Resize handler
    const resizeCanvas = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Main animation step
    const step = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      // Update Physics
      if (isPlaying) {
        // A. Repulsion (between all node pairs)
        for (let i = 0; i < nodes.length; i++) {
          const nodeA = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const nodeB = nodes[j];
            
            const dx = nodeB.x - nodeA.x;
            const dy = nodeB.y - nodeA.y;
            let dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 1) dist = 1;
            
            // Adjust repulsion based on node type
            const repStrength = (nodeA.type === 'skill' && nodeB.type === 'skill') ? 1600 : 2000;
            const force = repStrength / (dist * dist);
            
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            
            if (nodeA.fx === null) {
              nodeA.vx -= fx;
              nodeA.vy -= fy;
            }
            if (nodeB.fx === null) {
              nodeB.vx += fx;
              nodeB.vy += fy;
            }
          }
        }

        // B. Attraction along Links (Edges)
        links.forEach(link => {
          if (!showAiMatchEdges && link.type === 'aimatch') return;

          const sourceNode = nodes.find(n => n.id === link.source);
          const targetNode = nodes.find(n => n.id === link.target);
          if (!sourceNode || !targetNode) return;

          const dx = targetNode.x - sourceNode.x;
          const dy = targetNode.y - sourceNode.y;
          let dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 1) dist = 1;

          // AI Match links are longer and softer to prevent drawing nodes too closely together
          const restLength = link.type === 'aimatch' ? 240 : 140;
          const kAttr = link.type === 'aimatch' ? 0.015 : 0.038;
          const force = kAttr * (dist - restLength);

          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          if (sourceNode.fx === null) {
            sourceNode.vx += fx;
            sourceNode.vy += fy;
          }
          if (targetNode.fx === null) {
            targetNode.vx -= fx;
            targetNode.vy -= fy;
          }
        });

        // C. Center Pull (Gravity)
        nodes.forEach(node => {
          const dx = 0 - node.x;
          const dy = 0 - node.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const gravity = 0.022;
          
          if (node.fx === null) {
            node.vx += dx * gravity;
            node.vy += dy * gravity;
          }
        });

        // D. Apply Forces with friction
        nodes.forEach(node => {
          if (node.fx !== null) {
            node.x = node.fx;
            node.y = node.fy;
            node.vx = 0;
            node.vy = 0;
          } else {
            node.vx *= 0.80; // Friction dampener
            node.vy *= 0.80;
            
            // Limit speed to prevent erratic explosions
            const speed = Math.sqrt(node.vx * node.vx + node.vy * node.vy);
            const maxSpeed = 10;
            if (speed > maxSpeed) {
              node.vx = (node.vx / speed) * maxSpeed;
              node.vy = (node.vy / speed) * maxSpeed;
            }

            node.x += node.vx;
            node.y += node.vy;
          }
        });
      }

      // Render Canvas
      ctx.clearRect(0, 0, width, height);

      // If in Knowledge Flow Mode, darken the background and draw a space-like grid
      if (isFlowVisualized) {
        ctx.fillStyle = 'rgba(10, 15, 30, 0.96)';
        ctx.fillRect(0, 0, width, height);

        // Draw deep tech network gird lines in background
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.012)';
        ctx.lineWidth = 1.0;
        const gridSize = 40;
        ctx.beginPath();
        for (let x = 0; x < width; x += gridSize) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        for (let y = 0; y < height; y += gridSize) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();
      }

      // Save drawing state and apply Pan & Zoom transform
      ctx.save();
      const currentTransform = transformRef.current;
      ctx.translate(width / 2 + currentTransform.x, height / 2 + currentTransform.y);
      ctx.scale(currentTransform.k, currentTransform.k);

      // Draw Edges (Links)
      links.forEach(link => {
        if (!showAiMatchEdges && link.type === 'aimatch') return;

        const sourceNode = nodes.find(n => n.id === link.source);
        const targetNode = nodes.find(n => n.id === link.target);
        if (!sourceNode || !targetNode) return;

        // Apply filters
        if (nodeTypeFilter === 'user' && (sourceNode.type !== 'user' || targetNode.type !== 'user')) return;
        if (nodeTypeFilter === 'skill' && (sourceNode.type !== 'skill' || targetNode.type !== 'skill')) return;

        const isTeach = link.type === 'teach';
        const isAiMatch = link.type === 'aimatch';
        const isHovered = hoveredNode && (hoveredNode.id === link.source || hoveredNode.id === link.target);
        const isSelected = selectedNode && (selectedNode.id === link.source || selectedNode.id === link.target);

        // Link Drawing
        ctx.beginPath();
        ctx.moveTo(sourceNode.x, sourceNode.y);
        ctx.lineTo(targetNode.x, targetNode.y);

        // Setup dashed borders for AI Matches
        if (isAiMatch) {
          ctx.setLineDash([5, 5]);
        } else {
          ctx.setLineDash([]);
        }

        // Color and width variables based on flow state & selections
        if (isSelected) {
          ctx.strokeStyle = isAiMatch ? '#a855f7' : (isTeach ? '#4f46e5' : '#10b981');
          ctx.lineWidth = isAiMatch ? 2.5 : 3.0;
        } else if (isHovered) {
          ctx.strokeStyle = isAiMatch ? 'rgba(168, 85, 247, 0.75)' : (isTeach ? 'rgba(99, 102, 241, 0.75)' : 'rgba(16, 185, 129, 0.75)');
          ctx.lineWidth = 1.8;
        } else {
          // Normal state (Dim slightly in flow visualization mode to make active flows shine)
          if (isFlowVisualized) {
            ctx.strokeStyle = isAiMatch 
              ? 'rgba(168, 85, 247, 0.16)' 
              : (isTeach ? 'rgba(99, 102, 241, 0.12)' : 'rgba(16, 185, 129, 0.12)');
          } else {
            ctx.strokeStyle = isAiMatch 
              ? 'rgba(168, 85, 247, 0.32)' 
              : (isTeach ? 'rgba(99, 102, 241, 0.22)' : 'rgba(16, 185, 129, 0.22)');
          }
          ctx.lineWidth = 1.0;
        }

        ctx.stroke();
        ctx.setLineDash([]); // Reset line dash

        // Draw directional Arrowhead pointing to the target (skip for User-to-User AI Matches to make graph clean)
        const dx = targetNode.x - sourceNode.x;
        const dy = targetNode.y - sourceNode.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (!isAiMatch && dist > 40) {
          const targetOffset = targetNode.type === 'user' ? 26 : 38;
          const arrowX = targetNode.x - (dx / dist) * targetOffset;
          const arrowY = targetNode.y - (dy / dist) * targetOffset;

          const angle = Math.atan2(dy, dx);
          const arrowSize = 5.5;

          ctx.beginPath();
          ctx.moveTo(arrowX, arrowY);
          ctx.lineTo(
            arrowX - arrowSize * Math.cos(angle - Math.PI / 6),
            arrowY - arrowSize * Math.sin(angle - Math.PI / 6)
          );
          ctx.lineTo(
            arrowX - arrowSize * Math.cos(angle + Math.PI / 6),
            arrowY - arrowSize * Math.sin(angle + Math.PI / 6)
          );
          ctx.closePath();
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fill();
        }

        // --- KNOWLEDGE FLOW PULSE ANIMATION ---
        // Renders active flow particles traveling along pathways.
        const shouldAnimateFlow = isPlaying && (isFlowVisualized || isSelected || isHovered || Math.random() < 0.02);
        
        if (shouldAnimateFlow) {
          // Double frequency of particles in Knowledge Flow Mode
          const particleCount = isFlowVisualized ? 2 : 1;
          
          for (let pIdx = 0; pIdx < particleCount; pIdx++) {
            // Space out multi-particles using time offsets
            const timeDiv = isFlowVisualized ? (3000 / particleCount) : 2500;
            const timeOffset = pIdx * timeDiv;
            const flowProgress = ((Date.now() + timeOffset) % 2500) / 2500;
            
            const flowX = sourceNode.x + dx * flowProgress;
            const flowY = sourceNode.y + dy * flowProgress;
            
            // Render glowing pulse dot
            ctx.beginPath();
            const pulseRadius = isFlowVisualized ? (isSelected || isHovered ? 4.5 : 3.2) : 2.5;
            ctx.arc(flowX, flowY, pulseRadius, 0, 2 * Math.PI);
            
            ctx.fillStyle = isAiMatch ? '#d8b4fe' : (isTeach ? '#818cf8' : '#34d399');
            ctx.shadowColor = isAiMatch ? '#a855f7' : (isTeach ? '#4f46e5' : '#10b981');
            ctx.shadowBlur = isFlowVisualized ? 10 : 5;
            ctx.fill();
            ctx.shadowBlur = 0; // reset
          }
        }
      });

      // Draw Nodes
      nodes.forEach(node => {
        // Apply filters
        if (nodeTypeFilter === 'user' && node.type !== 'user') return;
        if (nodeTypeFilter === 'skill' && node.type !== 'skill') return;

        const isHovered = hoveredNode && hoveredNode.id === node.id;
        const isSelected = selectedNode && selectedNode.id === node.id;
        
        // A. CONCENTRIC RIPPLE WAVES FOR MAIN HUBS (Hub score > 75)
        // Visually depicts highly central nodes as distributors of knowledge
        if (isPlaying && showHubsGlow && node.hubScore >= 75) {
          const pulsePhase = (Date.now() / 800) % 1;
          const outerR = (node.type === 'user' ? 24 : 35) + pulsePhase * 35;
          
          ctx.beginPath();
          ctx.arc(node.x, node.y, outerR, 0, 2 * Math.PI);
          ctx.strokeStyle = `rgba(168, 85, 247, ${0.28 * (1 - pulsePhase)})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // B. Standard highlight pulsing halos
        if (showHubsGlow && node.highlight) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.type === 'user' ? 36 : 46, 0, 2 * Math.PI);
          
          let glowColor = 'rgba(168, 85, 247, 0.12)'; // Hub
          if (node.highlightType === 'mentor') glowColor = 'rgba(245, 158, 11, 0.14)'; // Gold
          if (node.highlightType === 'demand') glowColor = 'rgba(239, 68, 68, 0.12)'; // Red

          ctx.fillStyle = glowColor;
          ctx.fill();
          
          const pulseScale = 1 + 0.12 * Math.sin(Date.now() / 250);
          ctx.beginPath();
          ctx.arc(node.x, node.y, (node.type === 'user' ? 24 : 35) * pulseScale, 0, 2 * Math.PI);
          ctx.strokeStyle = glowColor.replace('0.12', '0.4').replace('0.14', '0.4');
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }

        if (node.type === 'user') {
          // USER NODE DRAWING
          const radius = 24;
          ctx.beginPath();
          ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
          
          if (isSelected) {
            ctx.shadowColor = 'rgba(168, 85, 247, 0.9)'; // Sleek Purple glow on selected user
            ctx.shadowBlur = 15;
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 3.5;
          } else if (isHovered) {
            ctx.shadowColor = '#818cf8';
            ctx.shadowBlur = 10;
            ctx.strokeStyle = '#818cf8';
            ctx.lineWidth = 2.2;
          } else if (node.hubScore >= 75) {
            ctx.strokeStyle = '#a855f7'; // Purple border for community central hubs
            ctx.lineWidth = 2.5;
          } else if (node.highlightType === 'mentor') {
            ctx.strokeStyle = '#f59e0b'; // Gold border for mentors
            ctx.lineWidth = 2.0;
          } else {
            ctx.strokeStyle = isFlowVisualized ? 'rgba(255, 255, 255, 0.65)' : 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 1.5;
          }
          ctx.stroke();
          ctx.shadowBlur = 0; // reset

          // Crop profile photo pattern
          ctx.save();
          ctx.beginPath();
          ctx.arc(node.x, node.y, radius - 1, 0, 2 * Math.PI);
          ctx.clip();

          const loadedImg = imageCache.current[node.id];
          if (loadedImg) {
            ctx.drawImage(loadedImg, node.x - radius, node.y - radius, radius * 2, radius * 2);
          } else {
            const grad = ctx.createRadialGradient(node.x, node.y, 2, node.x, node.y, radius);
            grad.addColorStop(0, '#818cf8');
            grad.addColorStop(1, '#4f46e5');
            ctx.fillStyle = grad;
            ctx.fill();
            
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const initial = node.label.charAt(0);
            ctx.fillText(initial, node.x, node.y);
          }
          ctx.restore();

          // Text labels below
          ctx.font = isSelected ? 'bold 12px "Outfit", system-ui, sans-serif' : '500 11px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = isFlowVisualized ? '#f3f4f6' : 'var(--text-main)';
          ctx.textAlign = 'center';
          ctx.fillText(node.label, node.x, node.y + radius + 15);

          // Subtext indicators
          if (node.hubScore >= 75) {
            ctx.font = 'bold 8px system-ui, sans-serif';
            ctx.fillStyle = '#c084fc';
            ctx.fillText(`⚡ HUB (${node.hubScore})`, node.x, node.y + radius + 25);
          } else if (node.highlightType === 'mentor') {
            ctx.font = '600 8px system-ui, sans-serif';
            ctx.fillStyle = '#f59e0b';
            ctx.fillText('⭐ MENTOR', node.x, node.y + radius + 25);
          }

        } else {
          // SKILL NODE DRAWING
          const sWidth = 76;
          const sHeight = 28;
          const rx = node.x - sWidth / 2;
          const ry = node.y - sHeight / 2;
          const cornerRadius = 6;

          if (isSelected) {
            ctx.shadowColor = '#10b981';
            ctx.shadowBlur = 12;
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 2.5;
          } else if (isHovered) {
            ctx.shadowColor = '#34d399';
            ctx.shadowBlur = 8;
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 1.8;
          } else if (node.hubScore >= 75) {
            ctx.strokeStyle = '#a855f7'; // Purple border for highly connected skills
            ctx.lineWidth = 2.0;
          } else if (node.highlightType === 'demand') {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)'; // Red
            ctx.lineWidth = 1.8;
          } else {
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
            ctx.lineWidth = 1.0;
          }
          
          ctx.beginPath();
          ctx.moveTo(rx + cornerRadius, ry);
          ctx.lineTo(rx + sWidth - cornerRadius, ry);
          ctx.quadraticCurveTo(rx + sWidth, ry, rx + sWidth, ry + cornerRadius);
          ctx.lineTo(rx + sWidth, ry + sHeight - cornerRadius);
          ctx.quadraticCurveTo(rx + sWidth, ry + sHeight, rx + sWidth - cornerRadius, ry + sHeight);
          ctx.lineTo(rx + cornerRadius, ry + sHeight);
          ctx.quadraticCurveTo(rx, ry + sHeight, rx, ry + sHeight - cornerRadius);
          ctx.lineTo(rx, ry + cornerRadius);
          ctx.quadraticCurveTo(rx, ry, rx + cornerRadius, ry);
          ctx.closePath();

          ctx.fillStyle = isFlowVisualized ? 'rgba(8, 12, 24, 0.92)' : 'rgba(17, 24, 39, 0.88)';
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0; // reset

          ctx.font = isSelected ? 'bold 11px system-ui, sans-serif' : '500 10px system-ui, sans-serif';
          ctx.fillStyle = node.hubScore >= 75 ? '#c084fc' : '#10b981';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          let displayLabel = node.label;
          if (displayLabel.length > 11) {
            displayLabel = displayLabel.slice(0, 9) + '..';
          }
          ctx.fillText(displayLabel, node.x, node.y);

          // Subtext indicators
          if (node.hubScore >= 75) {
            ctx.font = 'bold 7px system-ui, sans-serif';
            ctx.fillStyle = '#c084fc';
            ctx.fillText(`⚡ HUB (${node.hubScore})`, node.x, node.y + sHeight - 3);
          } else if (node.highlightType === 'demand') {
            ctx.font = '600 7px system-ui, sans-serif';
            ctx.fillStyle = '#ef4444';
            ctx.fillText('🔥 POPULAR', node.x, node.y + sHeight - 3);
          }
        }
      });

      ctx.restore();
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [loading, error, nodes, links, isPlaying, hoveredNode, selectedNode, nodeTypeFilter, showHubsGlow, isFlowVisualized, showAiMatchEdges]);

  // 3. Coordinate translation screen -> graph space
  const getGraphCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    
    const currentTransform = transformRef.current;
    const width = canvas.width;
    const height = canvas.height;
    
    const gx = (mx - width / 2 - currentTransform.x) / currentTransform.k;
    const gy = (my - height / 2 - currentTransform.y) / currentTransform.k;
    
    return { x: gx, y: gy, mx, my };
  };

  // 4. Mouse Handlers
  const handleMouseDown = (e) => {
    const coords = getGraphCoords(e);
    
    let hitNode = null;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      if (nodeTypeFilter === 'user' && node.type !== 'user') continue;
      if (nodeTypeFilter === 'skill' && node.type !== 'skill') continue;

      const dx = node.x - coords.x;
      const dy = node.y - coords.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      const hitRadius = node.type === 'user' ? 24 : 38;
      if (dist <= hitRadius) {
        hitNode = node;
        break;
      }
    }

    if (hitNode) {
      draggedNodeRef.current = hitNode;
      hitNode.fx = coords.x;
      hitNode.fy = coords.y;
    } else {
      isPanningRef.current = true;
      startPanRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseMove = (e) => {
    const coords = getGraphCoords(e);

    if (draggedNodeRef.current) {
      draggedNodeRef.current.fx = coords.x;
      draggedNodeRef.current.fy = coords.y;
      return;
    }

    if (isPanningRef.current) {
      const dx = e.clientX - startPanRef.current.x;
      const dy = e.clientY - startPanRef.current.y;
      
      setTransform(prev => ({
        ...prev,
        x: prev.x + dx,
        y: prev.y + dy
      }));
      
      startPanRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    let hoverNode = null;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      if (nodeTypeFilter === 'user' && node.type !== 'user') continue;
      if (nodeTypeFilter === 'skill' && node.type !== 'skill') continue;

      const dx = node.x - coords.x;
      const dy = node.y - coords.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      const hitRadius = node.type === 'user' ? 24 : 38;
      if (dist <= hitRadius) {
        hoverNode = node;
        break;
      }
    }
    
    setHoveredNode(hoverNode);
  };

  const handleMouseUp = (e) => {
    if (draggedNodeRef.current) {
      const node = draggedNodeRef.current;
      node.fx = null;
      node.fy = null;
      draggedNodeRef.current = null;
      setSelectedNode(node);
    }
    isPanningRef.current = false;
  };

  // Zoom Handler
  const handleWheel = (e) => {
    e.preventDefault();
    const scaleFactor = 1.08;
    const zoomDirection = e.deltaY < 0 ? 1 : -1;
    
    setTransform(prev => {
      let newK = zoomDirection > 0 ? prev.k * scaleFactor : prev.k / scaleFactor;
      newK = Math.min(3.0, Math.max(0.12, newK));
      return { ...prev, k: newK };
    });
  };

  const handleZoomIn = () => {
    setTransform(prev => ({ ...prev, k: Math.min(3.0, prev.k * 1.2) }));
  };

  const handleZoomOut = () => {
    setTransform(prev => ({ ...prev, k: Math.max(0.12, prev.k / 1.2) }));
  };

  const handleFitGraph = () => {
    setTransform({ x: 0, y: 0, k: 0.85 });
    setSelectedNode(null);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const matched = nodes.find(n => 
      n.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
    );

    if (matched) {
      setSelectedNode(matched);
      setTransform({
        x: -matched.x * 1.2,
        y: -matched.y * 1.2,
        k: 1.2
      });
      setError(null);
    } else {
      setError(`No community node matches "${searchQuery}"`);
    }
  };

  const selectNodeFromList = (nodeId) => {
    const matched = nodes.find(n => n.id === nodeId);
    if (matched) {
      setSelectedNode(matched);
      setTransform({
        x: -matched.x * 1.2,
        y: -matched.y * 1.2,
        k: 1.2
      });
    }
  };

  // Get AI recommendations from matching links (edges) directly for the selected user node
  const getAiConnections = () => {
    if (!selectedNode || selectedNode.type !== 'user') return [];
    return links.filter(l => l.type === 'aimatch' && (l.source === selectedNode.id || l.target === selectedNode.id));
  };

  return (
    <div className="community-network-page" style={{
      display: 'grid',
      gridTemplateColumns: '320px 1fr',
      height: 'calc(100vh - 100px)',
      gap: '20px',
      fontFamily: 'var(--font-display)',
      position: 'relative'
    }}>
      
      {/* 1. LEFT SIDEBAR: TOP HIGHLIGHTS & KEY STATS */}
      <aside className="network-sidebar" style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        overflowY: 'auto',
        paddingRight: '4px'
      }}>
        
        {/* Hub Title card */}
        <div style={{
          background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(168,85,247,0.08) 100%)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: '20px',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div style={{
              background: 'rgba(168, 85, 247, 0.12)',
              color: '#c084fc',
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Globe size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Community Hub</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>Centrality & Flows</span>
            </div>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4', margin: 0 }}>
            Visualizing bartering pathways. Purple dashed lines indicate Sentence Transformer AI matches showing high-compatibility swap channels.
          </p>
        </div>

        {/* Global Loading state */}
        {loading && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px 0',
            gap: '12px',
            color: 'var(--text-muted)'
          }}>
            <div className="spinner" style={{
              width: '30px',
              height: '30px',
              border: '3px solid var(--border-color)',
              borderTopColor: 'var(--primary)',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Aggregating flow paths...</span>
          </div>
        )}

        {/* Highlight widgets */}
        {!loading && highlights && (
          <>
            {/* KNOWLEDGE FLOW DIAGNOSTICS */}
            {flowStats && (
              <div className="sidebar-widget-card" style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                padding: '16px',
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                  <Activity size={16} style={{ color: '#c084fc' }} />
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Network Diagnostics</h3>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={{ background: 'var(--bg-card-sub, rgba(0,0,0,0.05))', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '8px', textAlign: 'center' }}>
                    <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500 }}>AI Match Channels</span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#c084fc', marginTop: '2px', display: 'block' }}>{flowStats.totalAiMatchEdges}</span>
                  </div>
                  <div style={{ background: 'var(--bg-card-sub, rgba(0,0,0,0.05))', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '8px', textAlign: 'center' }}>
                    <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500 }}>Structural Bridges</span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#10b981', marginTop: '2px', display: 'block' }}>{flowStats.totalStructuralEdges}</span>
                  </div>
                </div>

                <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', borderTop: '1px solid var(--border-color)', paddingTop: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Cohesion:</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{(flowStats.averageCentrality * 100).toFixed(1)}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', marginTop: '4px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Transfer Index:</span>
                  <span style={{ fontWeight: 700, color: '#c084fc' }}>{flowStats.knowledgeTransferVol} flow/s</span>
                </div>
              </div>
            )}

            {/* TOP NETWORK HUBS RANKED SCIENTIFICALLY */}
            <div className="sidebar-widget-card" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '16px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <Zap size={16} style={{ color: '#c084fc' }} />
                <h3 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Top Central Hubs (Hub Score)</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {highlights.topHubs.map((hub) => (
                  <div 
                    key={hub.id}
                    onClick={() => selectNodeFromList(hub.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      background: selectedNode?.id === hub.id ? 'var(--primary-light)' : 'transparent',
                      border: selectedNode?.id === hub.id ? '1px solid var(--primary)' : '1px solid transparent',
                      transition: 'all 0.2s ease'
                    }}
                    className="hover-card-bg"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      {hub.photo ? (
                        <img src={hub.photo} alt={hub.name} style={{ width: '20px', height: '20px', borderRadius: '50%' }} />
                      ) : (
                        <div style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '4px',
                          background: 'rgba(168, 85, 247, 0.1)',
                          color: '#c084fc',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.55rem',
                          fontWeight: 800
                        }}>SK</div>
                      )}
                      <span style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: 'var(--text-main)',
                        textOverflow: 'ellipsis',
                        overflow: 'hidden', whiteSpace: 'nowrap'
                      }}>{hub.name}</span>
                    </div>
                    
                    <span style={{
                      fontSize: '0.7rem',
                      background: 'rgba(168, 85, 247, 0.12)',
                      color: '#c084fc',
                      padding: '2px 6px',
                      borderRadius: '6px',
                      fontWeight: 700
                    }}>
                      ⚡ {hub.hubScore}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* MOST CONNECTED MENTORS */}
            <div className="sidebar-widget-card" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '16px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <Award size={16} style={{ color: '#f59e0b' }} />
                <h3 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Top Swapping Mentors</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {highlights.topMentors.map((mentor, i) => (
                  <div 
                    key={mentor.id} 
                    onClick={() => selectNodeFromList(mentor.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      background: selectedNode?.id === mentor.id ? 'var(--primary-light)' : 'transparent',
                      transition: 'all 0.2s ease',
                      border: selectedNode?.id === mentor.id ? '1px solid var(--primary)' : '1px solid transparent'
                    }}
                    className="hover-card-bg"
                  >
                    <div style={{ position: 'relative' }}>
                      <img 
                        src={mentor.profilePhoto} 
                        alt={mentor.name} 
                        style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #f59e0b' }} 
                      />
                      <span style={{
                        position: 'absolute',
                        bottom: '-2px',
                        right: '-2px',
                        background: '#f59e0b',
                        color: '#fff',
                        fontSize: '0.55rem',
                        fontWeight: 900,
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>{i + 1}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{mentor.name}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Teaches {mentor.teachCount} skills</div>
                    </div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f59e0b' }}>★ {mentor.rating.toFixed(1)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* HOTTEST SKILLS */}
            <div className="sidebar-widget-card" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '16px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <TrendingUp size={16} style={{ color: '#ef4444' }} />
                <h3 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Hottest Demanded Skills</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {highlights.topDemandedSkills.map((skill) => (
                  <div 
                    key={skill.name}
                    onClick={() => selectNodeFromList(`skill_${skill.name}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-md)',
                      background: selectedNode?.id === `skill_${skill.name}` ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
                      border: selectedNode?.id === `skill_${skill.name}` ? '1px solid #10b981' : '1px solid var(--border-color)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    className="hover-card-bg"
                  >
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#10b981' }}>{skill.name}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        fontSize: '0.65rem',
                        background: 'rgba(239, 68, 68, 0.12)',
                        color: '#ef4444',
                        padding: '2px 6px',
                        borderRadius: '6px',
                        fontWeight: 700
                      }}>
                        {skill.learnersCount} Learners
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </aside>

      {/* 2. CENTER PANEL: GRAPH CANVAS PLATFORM */}
      <main style={{
        position: 'relative',
        background: 'radial-gradient(circle at 50% 50%, var(--bg-card) 0%, rgba(17,24,39,0.02) 100%)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-lg)'
      }}>
        
        {/* CANVAS GRAPH */}
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          style={{
            width: '100%',
            height: '100%',
            cursor: hoveredNode ? 'pointer' : isPanningRef.current ? 'grabbing' : 'grab',
            display: 'block'
          }}
        />

        {/* FLOATING TOP-BAR OVERLAY (SEARCH & API ALERTS) */}
        <div style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          right: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
          zIndex: 10
        }}>
          
          {/* A. Search Bar Form */}
          <form 
            onSubmit={handleSearchSubmit} 
            style={{
              display: 'flex',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '4px 8px',
              width: '240px',
              alignItems: 'center',
              pointerEvents: 'auto',
              boxShadow: 'var(--shadow-md)',
              backdropFilter: 'blur(10px)'
            }}
          >
            <Search size={15} style={{ color: 'var(--text-muted)', marginRight: '6px' }} />
            <input 
              type="text" 
              placeholder="Search user or skill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                background: 'none',
                border: 'none',
                outline: 'none',
                width: '100%',
                fontSize: '0.8rem',
                color: 'var(--text-main)',
                padding: '4px 0'
              }}
            />
          </form>

          {/* B. Live API connection/Error Indicator */}
          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid #ef4444',
              borderRadius: 'var(--radius-md)',
              padding: '6px 12px',
              color: '#ef4444',
              fontSize: '0.75rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              pointerEvents: 'auto'
            }}>
              <span>⚠️ {error}</span>
              <button 
                onClick={() => setError(null)} 
                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}
              >
                ✕
              </button>
            </div>
          )}

          {/* Type Filtering overlay */}
          <div style={{
            display: 'flex',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '3px',
            gap: '2px',
            pointerEvents: 'auto',
            boxShadow: 'var(--shadow-md)',
            backdropFilter: 'blur(10px)'
          }}>
            {['all', 'user', 'skill'].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setNodeTypeFilter(type);
                  setSelectedNode(null);
                }}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: nodeTypeFilter === type ? 'var(--primary)' : 'transparent',
                  color: nodeTypeFilter === type ? '#ffffff' : 'var(--text-muted)',
                  textTransform: 'capitalize',
                  transition: 'all 0.2s ease'
                }}
              >
                {type === 'all' ? 'All' : `${type}s`}
              </button>
            ))}
          </div>

        </div>

        {/* FLOATING ACTION BOTTOM OVERLAY (PHYSICS & ZOOM BUTTONS) */}
        <div style={{
          position: 'absolute',
          bottom: '16px',
          left: '16px',
          right: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          pointerEvents: 'none',
          zIndex: 10
        }}>
          
          {/* Zoom controls (Left side) */}
          <div style={{
            display: 'flex',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '4px',
            gap: '2px',
            boxShadow: 'var(--shadow-md)',
            backdropFilter: 'blur(10px)',
            pointerEvents: 'auto'
          }}>
            <button className="icon-btn" onClick={handleZoomIn} title="Zoom In" style={{ padding: '6px', borderRadius: '4px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-main)' }}>
              <ZoomIn size={16} />
            </button>
            <button className="icon-btn" onClick={handleZoomOut} title="Zoom Out" style={{ padding: '6px', borderRadius: '4px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-main)' }}>
              <ZoomOut size={16} />
            </button>
            <button className="icon-btn" onClick={handleFitGraph} title="Reset Scale & Zoom" style={{ padding: '6px', borderRadius: '4px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-main)' }}>
              <Maximize size={16} />
            </button>
          </div>

          {/* Simulation logic controls (Right side) */}
          <div style={{
            display: 'flex',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '4px',
            gap: '4px',
            boxShadow: 'var(--shadow-md)',
            backdropFilter: 'blur(10px)',
            pointerEvents: 'auto'
          }}>
            
            {/* Toggle AI Semantic Edges */}
            <button 
              onClick={() => {
                setShowAiMatchEdges(!showAiMatchEdges);
                setSelectedNode(null);
              }}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                background: showAiMatchEdges ? 'rgba(168, 85, 247, 0.12)' : 'transparent',
                color: showAiMatchEdges ? '#c084fc' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '0.72rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Sparkles size={11} />
              <span>AI Edges</span>
            </button>

            {/* Toggle Knowledge Flow Mode */}
            <button 
              onClick={() => setIsFlowVisualized(!isFlowVisualized)}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                background: isFlowVisualized ? 'rgba(168, 85, 247, 0.22)' : 'transparent',
                color: isFlowVisualized ? '#c084fc' : 'var(--text-muted)',
                fontWeight: 700,
                fontSize: '0.72rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                border: isFlowVisualized ? '1px solid rgba(168,85,247,0.3)' : '1px solid transparent'
              }}
            >
              <Zap size={12} style={{ fill: isFlowVisualized ? '#c084fc' : 'none' }} />
              <span>Knowledge Flow</span>
            </button>

            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              title={isPlaying ? "Pause Physics Simulation" : "Resume Physics Simulation"}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                background: isPlaying ? 'rgba(239, 68, 68, 0.1)' : 'var(--primary-light)',
                color: isPlaying ? '#ef4444' : 'var(--primary)',
                fontWeight: 600,
                fontSize: '0.72rem',
                cursor: 'pointer'
              }}
            >
              {isPlaying ? <Pause size={12} /> : <Play size={12} />}
              <span>{isPlaying ? 'Pause' : 'Resume'}</span>
            </button>
          </div>

        </div>

      </main>

      {/* 3. RIGHT PANEL: DETAILS PANEL (SLIDES OPEN ON NODE CLICK) */}
      {selectedNode && (
        <aside className="network-details-panel" style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '320px',
          height: '100%',
          background: isFlowVisualized ? 'rgba(10, 15, 30, 0.94)' : 'var(--bg-card)',
          borderLeft: '1px solid var(--border-color)',
          borderRadius: '0 var(--radius-xl) var(--radius-xl) 0',
          boxShadow: 'var(--shadow-2xl)',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 20,
          animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          backdropFilter: 'blur(20px)',
          color: isFlowVisualized ? '#f3f4f6' : 'var(--text-main)'
        }}>
          {/* Keyframes style tag */}
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes slideIn {
              from { transform: translateX(100%); }
              to { transform: translateX(0); }
            }
          `}} />

          {/* Close Panel Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
            <button 
              onClick={() => setSelectedNode(null)} 
              style={{
                background: 'rgba(168, 85, 247, 0.12)',
                border: 'none',
                color: '#c084fc',
                cursor: 'pointer',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={15} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Header info */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '8px' }}>
              {selectedNode.type === 'user' ? (
                <img 
                  src={selectedNode.profilePhoto} 
                  alt={selectedNode.label} 
                  style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #a855f7' }}
                />
              ) : (
                <div style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: 'var(--radius-lg)',
                  background: 'rgba(168, 85, 247, 0.1)',
                  border: '2px solid #a855f7',
                  color: '#c084fc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  fontWeight: 950
                }}>
                  {selectedNode.label.slice(0,2).toUpperCase()}
                </div>
              )}

              <div style={{ marginTop: '8px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{selectedNode.label}</h3>
                <span style={{
                  fontSize: '0.65rem',
                  background: selectedNode.type === 'user' ? 'rgba(168, 85, 247, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                  color: selectedNode.type === 'user' ? '#c084fc' : '#10b981',
                  padding: '3px 8px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  display: 'inline-block',
                  marginTop: '4px'
                }}>
                  {selectedNode.type === 'user' ? '👨‍💼 Member Node' : '🏷️ Skill Node'}
                </span>
              </div>

              {selectedNode.type === 'user' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 700, color: '#f59e0b' }}>
                  ★ {selectedNode.rating.toFixed(1)} Rating
                </div>
              )}
            </div>

            {/* BIO CARD (ONLY FOR USERS) */}
            {selectedNode.type === 'user' && selectedNode.bio && (
              <div style={{
                background: 'rgba(168, 85, 247, 0.04)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                padding: '14px',
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                lineHeight: '1.45'
              }}>
                <span style={{ fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>Biography</span>
                "{selectedNode.bio}"
              </div>
            )}

            {/* SCIENTIFIC CENTRALITY / HUB STATS BLOCK */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Influence Centrality
              </h4>
              
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: '8px'
              }}>
                <div style={{ background: 'var(--primary-light)', padding: '10px 4px', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
                  <span style={{ fontSize: '0.58rem', color: 'var(--primary)', fontWeight: 600, display: 'block' }}>DEGREE</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>{selectedNode.degree}</span>
                  <span style={{ fontSize: '0.5rem', color: 'var(--primary)', display: 'block', marginTop: '2px' }}>Links</span>
                </div>

                <div style={{ background: 'rgba(168, 85, 247, 0.08)', padding: '10px 4px', borderRadius: 'var(--radius-lg)', textAlign: 'center', border: '1px solid rgba(168, 85, 247, 0.15)' }}>
                  <span style={{ fontSize: '0.58rem', color: '#c084fc', fontWeight: 600, display: 'block' }}>HUB SCORE</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#c084fc' }}>{selectedNode.hubScore}%</span>
                  <span style={{ fontSize: '0.5rem', color: '#c084fc', display: 'block', marginTop: '2px' }}>Centrality</span>
                </div>

                <div style={{ background: 'rgba(16, 185, 129, 0.08)', padding: '10px 4px', borderRadius: 'var(--radius-lg)', textAlign: 'center', border: '1px solid rgba(16, 185, 129, 0.15)' }}>
                  <span style={{ fontSize: '0.58rem', color: '#10b981', fontWeight: 600, display: 'block' }}>POPULARITY</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#10b981' }}>{selectedNode.popularity}%</span>
                  <span style={{ fontSize: '0.5rem', color: '#10b981', display: 'block', marginTop: '2px' }}>Social index</span>
                </div>
              </div>
            </div>

            {/* AI SEMANTIC MATCHES WIDGET (ONLY FOR USERS) */}
            {selectedNode.type === 'user' && showAiMatchEdges && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={14} style={{ color: '#c084fc' }} />
                  <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    AI Recommended Matches ({getAiConnections().length})
                  </h4>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '160px', overflowY: 'auto' }}>
                  {getAiConnections().length === 0 ? (
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center', padding: '6px 0', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                      No direct matching trades. Broaden your learn/teach lists!
                    </div>
                  ) : (
                    getAiConnections().map((conn) => {
                      const isTarget = conn.target === selectedNode.id;
                      const partnerNodeId = isTarget ? conn.source : conn.target;
                      const partnerNode = nodes.find(n => n.id === partnerNodeId);
                      
                      return (
                        <div 
                          key={conn.id}
                          onClick={() => selectNodeFromList(partnerNodeId)}
                          style={{
                            background: 'linear-gradient(135deg, rgba(168,85,247,0.06) 0%, rgba(99,102,241,0.06) 100%)',
                            border: '1.5px dashed rgba(168, 85, 247, 0.45)',
                            borderRadius: 'var(--radius-md)',
                            padding: '10px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          className="hover-card-bg"
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                            <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#c084fc' }}>
                              {partnerNode ? partnerNode.label : 'Collaborator'}
                            </span>
                            <span style={{ fontSize: '0.62rem', background: '#c084fc', color: '#fff', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>
                              {conn.score}% Match
                            </span>
                          </div>
                          <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0, lineHeight: '1.3' }}>
                            {isTarget 
                              ? `They offer "${conn.teachSkill}" which matches your learning goal "${conn.learnSkill}".`
                              : `They want "${conn.learnSkill}" which matches your offered skill "${conn.teachSkill}".`
                            }
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* NODE CONNECTION GRAPH DETAILS LIST */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0 }}>
              <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                All Network Connections ({selectedNode.connections.length})
              </h4>
              
              <div style={{
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                maxHeight: '160px',
                paddingRight: '2px'
              }}>
                {selectedNode.connections.length === 0 ? (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>Isolated node. No active links.</div>
                ) : (
                  selectedNode.connections.map((conn, idx) => (
                    <div 
                      key={`${conn.nodeId}-${idx}`}
                      onClick={() => selectNodeFromList(conn.nodeId)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      className="hover-card-bg"
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-main)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {conn.label}
                        </span>
                        <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                          {conn.type}
                        </span>
                      </div>
                      
                      <span style={{
                        fontSize: '0.62rem',
                        background: conn.relType.includes('Match') 
                          ? 'rgba(168, 85, 247, 0.12)' 
                          : (conn.relType.includes('taught') || conn.relType.includes('teaches') ? 'var(--primary-light)' : 'rgba(16, 185, 129, 0.1)'),
                        color: conn.relType.includes('Match') 
                          ? '#c084fc' 
                          : (conn.relType.includes('taught') || conn.relType.includes('teaches') ? 'var(--primary)' : '#10b981'),
                        padding: '2px 6px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        textAlign: 'right'
                      }}>
                        {conn.relType}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* ACTION CARD (PROPOSE SWAP FROM GRAPH) */}
            {selectedNode.type === 'user' && selectedNode.id !== `user_${user._id}` && (
              <button 
                onClick={() => {
                  window.location.href = `/marketplace?search=${encodeURIComponent(selectedNode.label)}`;
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background: 'var(--primary)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 'var(--radius-lg)',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-md)',
                  transition: 'all 0.2s ease',
                  marginTop: 'auto'
                }}
              >
                <span>Propose Skill Swap Contract</span>
                <ArrowRight size={14} />
              </button>
            )}

          </div>

        </aside>
      )}

    </div>
  );
};

export default CommunityNetwork;
