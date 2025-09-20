import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { databaseService } from './appwrite';

const MovieCard = ({ movie }) => {
  const { user, isAuthenticated } = useAuth();
  const [isFavorite, setIsFavorite] = useState(false);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [loading, setLoading] = useState(false);

  // TMDB image base URL
  const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
  
  const posterUrl = movie.poster_path 
    ? `${IMAGE_BASE_URL}${movie.poster_path}`
    : '/placeholder-poster.jpg';

  useEffect(() => {
    if (isAuthenticated && user) {
      checkFavoriteAndWatchlist();
    }
  }, [movie.id, user]);

  const checkFavoriteAndWatchlist = async () => {
    try {
      const [favoriteStatus, watchlistData] = await Promise.all([
        databaseService.isFavorite(user.$id, movie.id),
        databaseService.getWatchlist(user.$id)
      ]);
      
      setIsFavorite(favoriteStatus);
      setIsInWatchlist(watchlistData.some(item => item.movieId === movie.id.toString()));
    } catch (error) {
      console.error('Error checking favorite/watchlist status:', error);
    }
  };

  const handleFavoriteToggle = async () => {
    if (!isAuthenticated) {
      alert('Please log in to add favorites');
      return;
    }

    setLoading(true);
    try {
      if (isFavorite) {
        await databaseService.removeFromFavorites(user.$id, movie.id);
        setIsFavorite(false);
      } else {
        await databaseService.addToFavorites(user.$id, movie.id, movie);
        setIsFavorite(true);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      alert('Failed to update favorites');
    } finally {
      setLoading(false);
    }
  };

  const handleWatchlistToggle = async () => {
    if (!isAuthenticated) {
      alert('Please log in to add to watchlist');
      return;
    }

    setLoading(true);
    try {
      if (isInWatchlist) {
        await databaseService.removeFromWatchlist(user.$id, movie.id);
        setIsInWatchlist(false);
      } else {
        await databaseService.addToWatchlist(user.$id, movie.id, movie);
        setIsInWatchlist(true);
      }
    } catch (error) {
      console.error('Error toggling watchlist:', error);
      alert('Failed to update watchlist');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="movie-card">
      <div className="poster-container">
        <img 
          src={posterUrl}
          alt={`${movie.title} poster`}
          className="movie-poster"
          onError={(e) => {
            e.target.src = '/placeholder-poster.jpg';
          }}
        />
        
        {/* Action buttons overlay */}
        {isAuthenticated && (
          <div className="movie-actions">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleFavoriteToggle();
              }}
              disabled={loading}
              className={`action-btn ${isFavorite ? 'active' : ''}`}
              title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              ❤️
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleWatchlistToggle();
              }}
              disabled={loading}
              className={`action-btn ${isInWatchlist ? 'active' : ''}`}
              title={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              📋
            </button>
          </div>
        )}
      </div>
      
      <div className="movie-info">
        <h3 className="movie-title">{movie.title}</h3>
        <p className="movie-year">
          {movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A'}
        </p>
        <p className="movie-rating">
          ⭐ {movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}
        </p>
        {movie.overview && (
          <p className="movie-overview">
            {movie.overview.length > 150 
              ? `${movie.overview.substring(0, 150)}...` 
              : movie.overview}
          </p>
        )}
      </div>
    </div>
  );
};

export default MovieCard;