import React, { useState, useEffect } from 'react';
import MovieCard from './MovieCard';

const API_BASE_URL = "https://api.themoviedb.org/3";
const BEARER_TOKEN = import.meta.env.VITE_TMDB_BEARER_TOKEN;

const TrendingSection = () => {
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [todayTrending, setTodayTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('today'); // 'today' or 'week'

  useEffect(() => {
    fetchTrendingData();
  }, []);

  const fetchTrendingData = async () => {
    try {
      setLoading(true);
      setError('');

      if (!BEARER_TOKEN) {
        setError('TMDB API token not configured');
        setLoading(false);
        return;
      }

      const options = {
        method: 'GET',
        headers: {
          accept: 'application/json',
          Authorization: `Bearer ${BEARER_TOKEN}`
        }
      };

      // Fetch trending movies for today and this week from TMDB
      const [todayResponse, weekResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/trending/movie/day?language=en-US`, options),
        fetch(`${API_BASE_URL}/trending/movie/week?language=en-US`, options)
      ]);

      if (!todayResponse.ok || !weekResponse.ok) {
        throw new Error('Failed to fetch trending data from TMDB');
      }

      const [todayData, weekData] = await Promise.all([
        todayResponse.json(),
        weekResponse.json()
      ]);

      setTodayTrending(todayData.results?.slice(0, 10) || []);
      setTrendingMovies(weekData.results?.slice(0, 20) || []);
      
    } catch (error) {
      console.error('Error fetching trending data:', error);
      setError('Failed to load trending movies');
    } finally {
      setLoading(false);
    }
  };

  const formatTrendingScore = (popularity) => {
    if (popularity >= 1000) {
      return `${(popularity / 1000).toFixed(1)}k`;
    }
    return Math.round(popularity);
  };

  const TrendingMovieCard = ({ movie, rank }) => {
    const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w300';
    const posterUrl = movie.poster_path 
      ? `${IMAGE_BASE_URL}${movie.poster_path}`
      : '/placeholder-poster.jpg';

    return (
      <div className="trending-card">
        <div className="trending-rank">#{rank}</div>
        <div className="trending-poster">
          <img 
            src={posterUrl}
            alt={`${movie.title} poster`}
            onError={(e) => {
              e.target.src = '/placeholder-poster.jpg';
            }}
          />
        </div>
        <div className="trending-info">
          <h4 className="trending-title">{movie.title}</h4>
          <div className="trending-stats">
            <span className="trending-score">
              🔥 {formatTrendingScore(movie.popularity)}
            </span>
            <span className="trending-date">
              📅 {movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A'}
            </span>
          </div>
          <div className="trending-rating">
            ⭐ {movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <section className="trending-section">
        <h2 className="section-title">🔥 Trending Now</h2>
        <div className="loading-trending">
          <div className="loading-shimmer">Loading trending movies...</div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="trending-section">
        <h2 className="section-title">🔥 Trending Now</h2>
        <div className="error-message">
          {error}
          <button 
            onClick={fetchTrendingData}
            className="retry-button"
          >
            Try Again
          </button>
        </div>
      </section>
    );
  }

  const currentTrending = activeTab === 'today' ? todayTrending : trendingMovies;

  return (
    <section className="trending-section">
      <div className="trending-header">
        <h2 className="section-title">🔥 Trending Now</h2>
        <div className="trending-tabs">
          <button 
            className={`tab-button ${activeTab === 'today' ? 'active' : ''}`}
            onClick={() => setActiveTab('today')}
          >
            Today
          </button>
          <button 
            className={`tab-button ${activeTab === 'week' ? 'active' : ''}`}
            onClick={() => setActiveTab('week')}
          >
            This Week
          </button>
        </div>
      </div>

      {currentTrending.length === 0 ? (
        <div className="no-trending">
          <div className="empty-trending-icon">🎬</div>
          <h3>No trending data available</h3>
          <p>Unable to fetch trending movies from TMDB at the moment.</p>
        </div>
      ) : (
        <>
          {/* Netflix-style carousel for all trending movies */}
          <div className="trending-carousel-container">
            <div className="trending-carousel">
              {currentTrending.map((movie, index) => (
                <div key={movie.id} className="carousel-item">
                  <div className="carousel-rank">#{index + 1}</div>
                  <MovieCard movie={movie} />
                  <div className="carousel-overlay">
                    <div className="movie-quick-info">
                      <h4 className="carousel-title">{movie.title}</h4>
                      <div className="carousel-stats">
                        <span className="carousel-rating">⭐ {movie.vote_average?.toFixed(1)}</span>
                        <span className="carousel-popularity">🔥 {formatTrendingScore(movie.popularity)}</span>
                      </div>
                      <div className="carousel-year">
                        {movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Carousel navigation buttons */}
            <button className="carousel-nav carousel-nav-left" id="carousel-left">
              &#8249;
            </button>
            <button className="carousel-nav carousel-nav-right" id="carousel-right">
              &#8250;
            </button>
          </div>

          {/* Carousel indicators */}
          <div className="carousel-indicators">
            {Array.from({ length: Math.ceil(currentTrending.length / 5) }, (_, i) => (
              <button 
                key={i} 
                className="indicator-dot"
                data-slide={i}
              ></button>
            ))}
          </div>
        </>
      )}

      <div className="trending-footer">
        <p className="trending-note">
          Trending data powered by TMDB - updated daily based on global movie popularity
        </p>
        <button 
          onClick={fetchTrendingData}
          className="refresh-trending"
        >
          🔄 Refresh
        </button>
      </div>
    </section>
  );
};

export default TrendingSection;