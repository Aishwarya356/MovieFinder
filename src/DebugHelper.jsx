import React, { useState } from 'react';
import { databaseService, appwriteConfig } from './appwrite';

const DebugHelper = () => {
  const [debugInfo, setDebugInfo] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  const runDiagnostics = async () => {
    let info = '=== APPWRITE DIAGNOSTICS ===\n\n';
    
    // Check environment variables
    info += '1. Environment Variables:\n';
    info += `   - Project ID: ${appwriteConfig.projectId ? '✅ Set' : '❌ Missing'}\n`;
    info += `   - Database ID: ${appwriteConfig.databaseId ? '✅ Set' : '❌ Missing'}\n`;
    info += `   - Trending Collection ID: ${appwriteConfig.trendingCollectionId ? '✅ Set' : '❌ Missing'}\n`;
    info += `   - Endpoint: ${appwriteConfig.endpoint}\n\n`;

    // Test database connection
    info += '2. Database Connection:\n';
    try {
      const testResponse = await databaseService.getTrendingMovies(1);
      info += `   - Connection: ✅ Success\n`;
      info += `   - Trending documents found: ${testResponse.length}\n\n`;
    } catch (error) {
      info += `   - Connection: ❌ Failed\n`;
      info += `   - Error: ${error.message}\n\n`;
    }

    // Check trending data
    info += '3. Trending Data:\n';
    try {
      const [today, overall] = await Promise.all([
        databaseService.getTodayTrending(5).catch(() => []),
        databaseService.getTrendingMovies(5).catch(() => [])
      ]);
      info += `   - Today trending: ${today.length} items\n`;
      info += `   - Overall trending: ${overall.length} items\n`;
      
      if (overall.length > 0) {
        info += `   - Sample movie: ${overall[0].title} (Score: ${overall[0].trendingScore})\n`;
      }
    } catch (error) {
      info += `   - Error fetching: ${error.message}\n`;
    }

    info += '\n4. Quick Fix:\n';
    info += '   - If no trending data, click on some movies to generate data\n';
    info += '   - Check Appwrite Console for collection permissions\n';
    info += '   - Verify collection IDs match your .env file\n';

    setDebugInfo(info);
  };

  const createSampleData = async () => {
    try {
      // Create some sample trending data
      const sampleMovies = [
        { id: 550, title: 'Fight Club', poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg', vote_average: 8.4 },
        { id: 13, title: 'Forrest Gump', poster_path: '/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg', vote_average: 8.8 },
        { id: 122, title: 'The Lord of the Rings', poster_path: '/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg', vote_average: 8.9 }
      ];

      for (const movie of sampleMovies) {
        await databaseService.trackMovieInteraction(movie.id, movie, 'view');
        // Add multiple interactions to boost score
        await databaseService.trackMovieInteraction(movie.id, movie, 'favorite');
      }

      setDebugInfo('✅ Sample trending data created successfully!');
    } catch (error) {
      setDebugInfo(`❌ Failed to create sample data: ${error.message}`);
    }
  };

  if (!isVisible) {
    return (
      <button 
        onClick={() => setIsVisible(true)}
        className="debug-toggle"
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          background: '#333',
          color: 'white',
          border: 'none',
          padding: '10px',
          borderRadius: '5px',
          cursor: 'pointer',
          zIndex: 1000
        }}
      >
        🐛 Debug
      </button>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      right: '20px',
      background: 'rgba(0,0,0,0.9)',
      color: 'white',
      padding: '20px',
      borderRadius: '10px',
      maxWidth: '400px',
      maxHeight: '80vh',
      overflow: 'auto',
      zIndex: 1000,
      fontSize: '12px',
      fontFamily: 'monospace'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h3 style={{ margin: 0 }}>🐛 Trending Debug</h3>
        <button 
          onClick={() => setIsVisible(false)}
          style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>
      
      <div style={{ marginBottom: '15px' }}>
        <button 
          onClick={runDiagnostics}
          style={{ background: '#007acc', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', marginRight: '10px', cursor: 'pointer' }}
        >
          Run Diagnostics
        </button>
        <button 
          onClick={createSampleData}
          style={{ background: '#28a745', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}
        >
          Create Sample Data
        </button>
      </div>

      <pre style={{ whiteSpace: 'pre-wrap', fontSize: '11px', lineHeight: '1.4' }}>
        {debugInfo || 'Click "Run Diagnostics" to check your setup'}
      </pre>
    </div>
  );
};

export default DebugHelper;