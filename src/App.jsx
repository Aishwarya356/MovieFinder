import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./AuthContext.jsx";
import Search from "./Search.jsx";
import { default as MovieCard } from "./MovieCard.jsx";
import AuthModal from "./AuthModal.jsx";
import TrendingSection from "./TrendingSection.jsx";
import DebugHelper from "./DebugHelper.jsx";
import { useDebounce } from "./useDebounce.js";

const API_BASE_URL = "https://api.themoviedb.org/3";
const BEARER_TOKEN = import.meta.env.VITE_TMDB_BEARER_TOKEN;

const AppContent = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [movieList, setMovieList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Debounce search term
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const { user, logout, isAuthenticated } = useAuth();

  // Fetch movies (either discover or search)
  const fetchMovies = async (query = "") => {
    setIsLoading(true);
    setErrorMessage("");

    if (!BEARER_TOKEN) {
      setErrorMessage("Configuration error: Bearer token not found");
      setIsLoading(false);
      return;
    }

    try {
      const endpoint = query
        ? `${API_BASE_URL}/search/movie?include_adult=false&language=en-US&page=1&query=${encodeURIComponent(query)}`
        : `${API_BASE_URL}/discover/movie?include_adult=false&language=en-US&page=1&sort_by=popularity.desc`;

      const options = {
        method: 'GET',
        headers: {
          accept: 'application/json',
          Authorization: `Bearer ${BEARER_TOKEN}`
        }
      };

      const response = await fetch(endpoint, options);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch movies`);
      }

      const data = await response.json();
      setMovieList(data.results || []);

      if (data.results && data.results.length === 0) {
        setErrorMessage(query ? "No movies found for your search." : "No movies available.");
      }
    } catch (error) {
      console.error("Error fetching movies:", error);
      setErrorMessage("Error fetching movies. Please try again later.");
      setMovieList([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load (popular movies)
  useEffect(() => {
    fetchMovies();
  }, []);

  // Update movies when debouncedSearchTerm changes
  useEffect(() => {
    if (debouncedSearchTerm.trim() !== "") {
      fetchMovies(debouncedSearchTerm.trim());
    } else {
      fetchMovies();
    }
  }, [debouncedSearchTerm]);

  const handleLogout = async () => {
    const result = await logout();
    if (result.success) {
      console.log("Logged out successfully");
    }
  };

  return (
    <main>
      <div className="pattern" />
      <div className="wrapper">
        <header>
          <div className="header-nav">
            <div className="logo">
              <h1>MovieFinder</h1>
            </div>
            <div className="auth-section">
              {isAuthenticated ? (
                <div className="user-menu">
                  <span className="welcome-text">Welcome, {user?.name}!</span>
                  <button onClick={handleLogout} className="logout-btn">
                    Logout
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setShowAuthModal(true)}
                  className="login-btn"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
          
          <div className="hero-section">
            <img src="./hero-img.png" alt="Hero Banner" />
            <h1>
              Find <span className="text-gradient">Movies</span> You'll Enjoy Without the Hassle
            </h1>
            <p className="text-gray-100 mt-4 text-center">
              Discover your next favorite movie in seconds.
            </p>
            <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
          </div>
        </header>

        {/* Trending Section - Only show if there's no search */}
        {!debouncedSearchTerm.trim() && <TrendingSection />}

        <section className="all-movies">
          <h2 className="mt-[20px]">
            {debouncedSearchTerm.trim() ? `Search Results for "${debouncedSearchTerm}"` : "All Movies"}
          </h2>
          {isLoading ? (
            <p className="text-white">Loading...</p>
          ) : errorMessage ? (
            <p className="text-red-500">{errorMessage}</p>
          ) : movieList.length > 0 ? (
            <div className="movies-grid">
              {movieList.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          ) : (
            <p className="text-gray-300">No movies to display.</p>
          )}
        </section>
      </div>

      {/* Auth Modal */}
      <AuthModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
      />

      {/* Debug Helper - Remove in production */}
      <DebugHelper />
    </main>
  );
};

// Main App component with Auth Provider
const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;