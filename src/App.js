import React, { useState, useEffect } from 'react';

const Weighted2OptDemo = () => {
  // Data kota dengan koordinat dan weight matrix
  const cities = [
    { id: 0, name: 'A', x: 100, y: 150 },
    { id: 1, name: 'B', x: 250, y: 100 },
    { id: 2, name: 'C', x: 400, y: 120 },
    { id: 3, name: 'D', x: 500, y: 200 },
    { id: 4, name: 'E', x: 450, y: 320 },
    { id: 5, name: 'F', x: 300, y: 380 },
    { id: 6, name: 'G', x: 150, y: 350 },
    { id: 7, name: 'H', x: 50, y: 250 }
  ];

  // Weight matrix (symmetric)
  const weights = [
    [0,   15,  20,  35,  40,  30,  25,  18],  // A
    [15,  0,   12,  28,  35,  32,  28,  22],  // B
    [20,  12,  0,   18,  25,  35,  40,  35],  // C
    [35,  28,  18,  0,   15,  30,  45,  50],  // D
    [40,  35,  25,  15,  0,   20,  35,  45],  // E
    [30,  32,  35,  30,  20,  0,   18,  28],  // F
    [25,  28,  40,  45,  35,  18,  0,   12],  // G
    [18,  22,  35,  50,  45,  28,  12,  0 ]   // H
  ];

  // State
  const [currentTour, setCurrentTour] = useState([0, 3, 1, 4, 7, 2, 6, 5]);
  const [iteration, setIteration] = useState(0);
  const [totalDistance, setTotalDistance] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [improvements, setImprovements] = useState([]);
  const [currentSwap, setCurrentSwap] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const [algorithm, setAlgorithm] = useState('best'); // 'first', 'best', 'random'

  // Get weight between two cities
  const getWeight = (city1, city2) => {
    return weights[city1][city2];
  };

  // Calculate total tour distance
  const calculateTotalDistance = (tour) => {
    let total = 0;
    for (let i = 0; i < tour.length; i++) {
      const current = tour[i];
      const next = tour[(i + 1) % tour.length];
      total += getWeight(current, next);
    }
    return total;
  };

  // Calculate improvement from 2-opt swap
  const calculateImprovement = (tour, i, j) => {
    const n = tour.length;
    
    // Old edges that will be removed
    const oldEdge1 = { from: tour[i], to: tour[(i + 1) % n] };
    const oldEdge2 = { from: tour[j], to: tour[(j + 1) % n] };
    const oldDist = getWeight(oldEdge1.from, oldEdge1.to) + getWeight(oldEdge2.from, oldEdge2.to);
    
    // New edges that will be added
    const newEdge1 = { from: tour[i], to: tour[j] };
    const newEdge2 = { from: tour[(i + 1) % n], to: tour[(j + 1) % n] };
    const newDist = getWeight(newEdge1.from, newEdge1.to) + getWeight(newEdge2.from, newEdge2.to);
    
    return {
      improvement: oldDist - newDist,
      oldEdges: [oldEdge1, oldEdge2],
      newEdges: [newEdge1, newEdge2],
      oldDist,
      newDist
    };
  };

  // Apply 2-opt swap
  const apply2Opt = (tour, i, j) => {
    const newTour = [...tour];
    // Reverse segment from i+1 to j (inclusive)
    newTour.splice(i + 1, j - i, ...newTour.slice(i + 1, j + 1).reverse());
    return newTour;
  };

  // Find first 2-opt improvement (First Improvement strategy)
  const findFirst2OptImprovement = (tour) => {
    const n = tour.length;
    
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        
        const details = calculateImprovement(tour, i, j);
        if (details.improvement > 0) {
          return {
            hasImprovement: true,
            i: i,
            j: j,
            details: details
          };
        }
      }
    }
    
    return {
      hasImprovement: false,
      i: -1,
      j: -1,
      details: null
    };
  };

  // Find best 2-opt improvement (Best Improvement strategy)
  const findBest2OptImprovement = (tour) => {
    const n = tour.length;
    let bestImprovement = 0;
    let bestI = -1, bestJ = -1;
    let bestDetails = null;
    
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        
        const details = calculateImprovement(tour, i, j);
        if (details.improvement > bestImprovement) {
          bestImprovement = details.improvement;
          bestI = i;
          bestJ = j;
          bestDetails = details;
        }
      }
    }
    
    return {
      hasImprovement: bestImprovement > 0,
      i: bestI,
      j: bestJ,
      details: bestDetails
    };
  };

  // Find random 2-opt improvement (Random Selection strategy)
  const findRandom2OptImprovement = (tour) => {
    const n = tour.length;
    const maxAttempts = 100; // Prevent infinite loop
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const i = Math.floor(Math.random() * n);
      let j = Math.floor(Math.random() * n);
      
      // Ensure j is valid (not adjacent to i)
      if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1) || (j === 0 && i === n - 1)) {
        continue;
      }
      
      // Ensure i < j for consistency
      if (i > j) {
        [i, j] = [j, i];
      }
      
      const details = calculateImprovement(tour, i, j);
      if (details.improvement > 0) {
        return {
          hasImprovement: true,
          i: i,
          j: j,
          details: details
        };
      }
    }
    
    return {
      hasImprovement: false,
      i: -1,
      j: -1,
      details: null
    };
  };

  // Generate random tour
  const generateRandomTour = () => {
    const tour = Array.from({ length: cities.length }, (_, i) => i);
    
    // Fisher-Yates shuffle
    for (let i = tour.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tour[i], tour[j]] = [tour[j], tour[i]];
    }
    
    return tour;
  };

  // Run one iteration based on selected algorithm
  const runOneIteration = () => {
    let result;
    
    switch (algorithm) {
      case 'first':
        result = findFirst2OptImprovement(currentTour);
        break;
      case 'best':
        result = findBest2OptImprovement(currentTour);
        break;
      case 'random':
        result = findRandom2OptImprovement(currentTour);
        break;
      default:
        result = findBest2OptImprovement(currentTour);
    }
    
    if (result.hasImprovement) {
      const newTour = apply2Opt(currentTour, result.i, result.j);
      setCurrentTour(newTour);
      setCurrentSwap({
        i: result.i,
        j: result.j,
        details: result.details,
        algorithm: algorithm
      });
      setImprovements(prev => [...prev, {
        iteration: iteration + 1,
        improvement: result.details.improvement,
        oldEdges: result.details.oldEdges,
        newEdges: result.details.newEdges,
        oldDist: result.details.oldDist,
        newDist: result.details.newDist,
        algorithm: algorithm
      }]);
      setIteration(prev => prev + 1);
      return true;
    } else {
      setIsRunning(false);
      setCurrentSwap(null);
      return false;
    }
  };

  // Auto run effect
  useEffect(() => {
    let timer;
    if (isRunning) {
      timer = setTimeout(() => {
        const hasImprovement = runOneIteration();
        if (!hasImprovement) {
          setIsRunning(false);
        }
      }, 2000);
    }
    return () => clearTimeout(timer);
  }, [isRunning, currentTour, iteration]);

  // Update total distance when tour changes
  useEffect(() => {
    setTotalDistance(calculateTotalDistance(currentTour));
  }, [currentTour]);

  // Reset to random tour
  const resetTour = () => {
    const newRandomTour = generateRandomTour();
    setCurrentTour(newRandomTour);
    setIteration(0);
    setImprovements([]);
    setCurrentSwap(null);
    setIsRunning(false);
  };

  // Render the tour visualization
  const renderTour = () => {
    const edges = [];
    for (let i = 0; i < currentTour.length; i++) {
      const from = currentTour[i];
      const to = currentTour[(i + 1) % currentTour.length];
      edges.push({ from, to, weight: getWeight(from, to), index: i });
    }

    return (
      <svg width="600" height="450" className="border-2 border-gray-300 rounded bg-white">
        {/* Grid */}
        <defs>
          <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#f0f0f0" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        
        {/* Render edges */}
        {edges.map((edge) => {
          const fromCity = cities[edge.from];
          const toCity = cities[edge.to];
          
          // Check if this edge is being swapped
          let strokeColor = "#3b82f6";
          let strokeWidth = "3";
          let isDashed = false;
          
          if (currentSwap) {
            // Check if this is an old edge (being removed)
            const isOldEdge = currentSwap.details.oldEdges.some(oldEdge => 
              (oldEdge.from === edge.from && oldEdge.to === edge.to) ||
              (oldEdge.from === edge.to && oldEdge.to === edge.from)
            );
            
            // Check if this is a new edge (being added)
            const isNewEdge = currentSwap.details.newEdges.some(newEdge => 
              (newEdge.from === edge.from && newEdge.to === edge.to) ||
              (newEdge.from === edge.to && newEdge.to === edge.from)
            );
            
            if (isOldEdge) {
              strokeColor = "#ef4444";
              isDashed = true;
              strokeWidth = "4";
            } else if (isNewEdge) {
              strokeColor = "#22c55e";
              strokeWidth = "4";
            }
          }
          
          // Hover effect
          if (hoveredEdge === edge.index) {
            strokeWidth = parseInt(strokeWidth) + 2 + "";
          }
          
          // Calculate midpoint for weight label
          const midX = (fromCity.x + toCity.x) / 2;
          const midY = (fromCity.y + toCity.y) / 2;
          
          return (
            <g key={`edge-${edge.index}`}>
              <line
                x1={fromCity.x}
                y1={fromCity.y}
                x2={toCity.x}
                y2={toCity.y}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeDasharray={isDashed ? "8,4" : "none"}
                onMouseEnter={() => setHoveredEdge(edge.index)}
                onMouseLeave={() => setHoveredEdge(null)}
                className="cursor-pointer"
              />
              
              {/* Weight label */}
              <circle
                cx={midX}
                cy={midY}
                r="12"
                fill="white"
                stroke={strokeColor}
                strokeWidth="2"
              />
              <text
                x={midX}
                y={midY + 4}
                textAnchor="middle"
                className="text-xs font-bold fill-gray-700"
              >
                {edge.weight}
              </text>
            </g>
          );
        })}
        
        {/* Render cities */}
        {cities.map((city) => (
          <g key={city.id}>
            <circle
              cx={city.x}
              cy={city.y}
              r="20"
              fill="#6366f1"
              stroke="#ffffff"
              strokeWidth="3"
            />
            <text
              x={city.x}
              y={city.y + 5}
              textAnchor="middle"
              className="text-white font-bold text-lg"
            >
              {city.name}
            </text>
          </g>
        ))}
        
        {/* Tour order numbers */}
        {currentTour.map((cityId, order) => {
          const city = cities[cityId];
          return (
            <text
              key={`order-${order}`}
              x={city.x + 25}
              y={city.y - 25}
              className="text-sm font-bold fill-purple-600"
            >
              {order + 1}
            </text>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-6 bg-gray-50 min-h-screen">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-center mb-6 text-gray-800">
          2-Opt TSP with Weighted Edges
        </h1>
        
        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-purple-50 p-4 rounded-lg">
            <h3 className="font-bold text-lg mb-2">Algorithm</h3>
            <select 
              value={algorithm} 
              onChange={(e) => setAlgorithm(e.target.value)}
              disabled={isRunning}
              className="w-full p-2 border border-gray-300 rounded text-sm disabled:bg-gray-100"
            >
              <option value="first">First Improvement</option>
              <option value="best">Best Improvement</option>
              <option value="random">Random Selection</option>
            </select>
            <div className="mt-2 text-xs text-gray-600">
              {algorithm === 'first' && "Apply first good swap found"}
              {algorithm === 'best' && "Find and apply best swap"}
              {algorithm === 'random' && "Random edge pair selection"}
            </div>
          </div>
          
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-bold text-lg mb-2">Controls</h3>
            <div className="space-y-2">
              <button 
                onClick={() => setIsRunning(!isRunning)}
                className="w-full bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded disabled:bg-gray-400 text-sm"
              >
                {isRunning ? 'Pause' : 'Start Auto'}
              </button>
              <button 
                onClick={() => runOneIteration()}
                disabled={isRunning}
                className="w-full bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded disabled:bg-gray-400 text-sm"
              >
                Step Once
              </button>
            </div>
          </div>
          
          <div className="bg-red-50 p-4 rounded-lg">
            <h3 className="font-bold text-lg mb-2">Reset</h3>
            <button 
              onClick={resetTour}
              className="w-full bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded text-sm"
            >
              Random Tour
            </button>
            <div className="mt-2 text-xs text-gray-600">
              Generate new random starting tour
            </div>
          </div>
          
          <div className="bg-green-50 p-4 rounded-lg">
            <h3 className="font-bold text-lg mb-2">Statistics</h3>
            <div className="space-y-1 text-sm">
              <p><strong>Algorithm:</strong> {algorithm.charAt(0).toUpperCase() + algorithm.slice(1)}</p>
              <p><strong>Iteration:</strong> {iteration}</p>
              <p><strong>Total Distance:</strong> {totalDistance}</p>
              <p><strong>Improvements:</strong> {improvements.length}</p>
              {currentSwap && (
                <p className="text-green-600">
                  <strong>Last Improvement:</strong> {currentSwap.details.improvement}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tour Visualization */}
          <div>
            <h3 className="text-xl font-bold mb-4">Current Tour (Total: {totalDistance})</h3>
            {renderTour()}
            
            {/* Tour sequence */}
            <div className="mt-4 p-3 bg-gray-100 rounded">
              <strong>Tour Sequence:</strong>
              <div className="mt-2 font-mono text-sm">
                {currentTour.map((cityId, index) => (
                  <span key={index} className="inline-block mx-1">
                    {cities[cityId].name}
                    {index < currentTour.length - 1 && ' → '}
                  </span>
                ))}
                {' → ' + cities[currentTour[0]].name}
              </div>
            </div>
          </div>
          
          {/* Calculation Details */}
          <div>
            {currentSwap && (
              <div className="bg-blue-50 p-4 rounded-lg mb-4">
                <h3 className="text-lg font-bold mb-3">Last 2-Opt Calculation</h3>
                <div className="mb-2 text-sm">
                  <span className="bg-purple-200 px-2 py-1 rounded text-xs font-bold">
                    {currentSwap.algorithm.toUpperCase()} IMPROVEMENT
                  </span>
                </div>
                
                <div className="space-y-3 text-sm">
                  <div>
                    <strong className="text-red-600">Removed Edges:</strong>
                    <div className="ml-4">
                      {currentSwap.details.oldEdges.map((edge, i) => (
                        <div key={i}>
                          {cities[edge.from].name}→{cities[edge.to].name}: 
                          <span className="font-bold ml-1">{getWeight(edge.from, edge.to)}</span>
                        </div>
                      ))}
                      <div className="font-bold text-red-600">
                        Total: {currentSwap.details.oldDist}
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <strong className="text-green-600">Added Edges:</strong>
                    <div className="ml-4">
                      {currentSwap.details.newEdges.map((edge, i) => (
                        <div key={i}>
                          {cities[edge.from].name}→{cities[edge.to].name}: 
                          <span className="font-bold ml-1">{getWeight(edge.from, edge.to)}</span>
                        </div>
                      ))}
                      <div className="font-bold text-green-600">
                        Total: {currentSwap.details.newDist}
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-yellow-200 p-2 rounded">
                    <strong>Improvement:</strong> {currentSwap.details.oldDist} - {currentSwap.details.newDist} = 
                    <span className="font-bold text-green-600 ml-1">
                      {currentSwap.details.improvement}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Improvements History */}
            <div>
              <h3 className="text-lg font-bold mb-3">Improvements History</h3>
              <div className="max-h-96 overflow-y-auto bg-gray-100 p-3 rounded">
                {improvements.length === 0 ? (
                  <p className="text-gray-500 text-center">No improvements yet</p>
                ) : (
                  improvements.slice(-5).reverse().map((imp, index) => (
                    <div key={index} className="mb-3 p-3 bg-white rounded text-sm border">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-bold text-blue-600">Iteration {imp.iteration}</div>
                        <span className="bg-gray-200 px-2 py-1 rounded text-xs font-bold">
                          {imp.algorithm?.toUpperCase() || 'BEST'}
                        </span>
                      </div>
                      
                      <div className="mt-1">
                        <span className="text-red-600">Removed:</span> 
                        {imp.oldEdges.map((edge, i) => (
                          <span key={i} className="ml-1">
                            {cities[edge.from].name}→{cities[edge.to].name}({getWeight(edge.from, edge.to)})
                            {i < imp.oldEdges.length - 1 && ', '}
                          </span>
                        ))}
                      </div>
                      
                      <div>
                        <span className="text-green-600">Added:</span>
                        {imp.newEdges.map((edge, i) => (
                          <span key={i} className="ml-1">
                            {cities[edge.from].name}→{cities[edge.to].name}({getWeight(edge.from, edge.to)})
                            {i < imp.newEdges.length - 1 && ', '}
                          </span>
                        ))}
                      </div>
                      
                      <div className="font-bold text-green-600">
                        Saved: {imp.improvement}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Weight Matrix */}
        <div className="mt-8 bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-bold mb-4">Weight Matrix</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-300 text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-2 py-1 text-xs"></th>
                  {cities.map(city => (
                    <th key={city.id} className="border border-gray-300 px-2 py-1 font-bold text-xs">
                      {city.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cities.map((fromCity, i) => (
                  <tr key={fromCity.id}>
                    <td className="border border-gray-300 px-2 py-1 font-bold bg-gray-100 text-xs">
                      {fromCity.name}
                    </td>
                    {cities.map((toCity, j) => (
                      <td 
                        key={toCity.id} 
                        className={`border border-gray-300 px-2 py-1 text-center text-xs ${
                          i === j ? 'bg-gray-200' : 'hover:bg-blue-50'
                        }`}
                      >
                        {i === j ? '-' : weights[i][j]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Weighted2OptDemo;