import { Client, Account, Databases, Query } from 'appwrite';

// Appwrite configuration
export const appwriteConfig = {
  endpoint: import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1',
  projectId: import.meta.env.VITE_APPWRITE_PROJECT_ID,
  databaseId: import.meta.env.VITE_APPWRITE_DATABASE_ID,
  
  // Collection IDs
  favoritesCollectionId: import.meta.env.VITE_APPWRITE_FAVORITES_COLLECTION_ID,
  watchlistCollectionId: import.meta.env.VITE_APPWRITE_WATCHLIST_COLLECTION_ID,
  reviewsCollectionId: import.meta.env.VITE_APPWRITE_REVIEWS_COLLECTION_ID,
  trendingCollectionId: import.meta.env.VITE_APPWRITE_TRENDING_COLLECTION_ID,
};

// Initialize Appwrite client
const client = new Client()
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId);

// Initialize services
export const account = new Account(client);
export const databases = new Databases(client);

// Auth functions
export const authService = {
  // Create account
  async createAccount(email, password, name) {
    try {
      const userAccount = await account.create('unique()', email, password, name);
      if (userAccount) {
        return await this.login(email, password);
      } else {
        return userAccount;
      }
    } catch (error) {
      throw error;
    }
  },

  // Login
  async login(email, password) {
    try {
      return await account.createEmailSession(email, password);
    } catch (error) {
      throw error;
    }
  },

  // Get current user
  async getCurrentUser() {
    try {
      return await account.get();
    } catch (error) {
      return null;
    }
  },

  // Logout
  async logout() {
    try {
      await account.deleteSessions();
    } catch (error) {
      throw error;
    }
  }
};

// Database functions
export const databaseService = {
  // Add to favorites
  async addToFavorites(userId, movieId, movieData) {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.favoritesCollectionId,
        'unique()',
        {
          userId,
          movieId: movieId.toString(),
          title: movieData.title,
          poster_path: movieData.poster_path,
          release_date: movieData.release_date,
          vote_average: movieData.vote_average,
          overview: movieData.overview
        }
      );
    } catch (error) {
      throw error;
    }
  },

  // Remove from favorites
  async removeFromFavorites(userId, movieId) {
    try {
      const favorites = await this.getFavorites(userId);
      const favorite = favorites.find(fav => fav.movieId === movieId.toString());
      if (favorite) {
        return await databases.deleteDocument(
          appwriteConfig.databaseId,
          appwriteConfig.favoritesCollectionId,
          favorite.$id
        );
      }
    } catch (error) {
      throw error;
    }
  },

  // Get user favorites
  async getFavorites(userId) {
    try {
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.favoritesCollectionId,
        [Query.equal('userId', userId)]
      );
      return response.documents;
    } catch (error) {
      throw error;
    }
  },

  // Check if movie is favorited
  async isFavorite(userId, movieId) {
    try {
      const favorites = await this.getFavorites(userId);
      return favorites.some(fav => fav.movieId === movieId.toString());
    } catch (error) {
      return false;
    }
  },

  // Add to watchlist
  async addToWatchlist(userId, movieId, movieData) {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.watchlistCollectionId,
        'unique()',
        {
          userId,
          movieId: movieId.toString(),
          title: movieData.title,
          poster_path: movieData.poster_path,
          release_date: movieData.release_date,
          vote_average: movieData.vote_average,
          overview: movieData.overview
        }
      );
    } catch (error) {
      throw error;
    }
  },

  // Remove from watchlist
  async removeFromWatchlist(userId, movieId) {
    try {
      const watchlist = await this.getWatchlist(userId);
      const item = watchlist.find(item => item.movieId === movieId.toString());
      if (item) {
        return await databases.deleteDocument(
          appwriteConfig.databaseId,
          appwriteConfig.watchlistCollectionId,
          item.$id
        );
      }
    } catch (error) {
      throw error;
    }
  },

  // Get user watchlist
  async getWatchlist(userId) {
    try {
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.watchlistCollectionId,
        [Query.equal('userId', userId)]
      );
      return response.documents;
    } catch (error) {
      throw error;
    }
  },

  // Add review
  async addReview(userId, movieId, rating, review, movieTitle) {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.reviewsCollectionId,
        'unique()',
        {
          userId,
          movieId: movieId.toString(),
          movieTitle,
          rating,
          review,
          createdAt: new Date().toISOString()
        }
      );
    } catch (error) {
      throw error;
    }
  },

  // Get reviews for a movie
  async getMovieReviews(movieId) {
    try {
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.reviewsCollectionId,
        [Query.equal('movieId', movieId.toString())]
      );
      return response.documents;
    } catch (error) {
      throw error;
    }
  },

  // Track movie view/interaction for trending
  async trackMovieInteraction(movieId, movieData, interactionType = 'view') {
    try {
      // First, check if movie already exists in trending collection
      const existing = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.trendingCollectionId,
        [Query.equal('movieId', movieId.toString())]
      );

      if (existing.documents.length > 0) {
        // Update existing record
        const doc = existing.documents[0];
        const newCount = doc.viewCount + (interactionType === 'view' ? 1 : 2); // favorites/watchlist worth 2 points
        const newScore = this.calculateTrendingScore(newCount, doc.createdAt);
        
        return await databases.updateDocument(
          appwriteConfig.databaseId,
          appwriteConfig.trendingCollectionId,
          doc.$id,
          {
            viewCount: newCount,
            trendingScore: newScore,
            lastInteraction: new Date().toISOString(),
            // Update movie data in case it changed
            title: movieData.title,
            poster_path: movieData.poster_path,
            vote_average: movieData.vote_average,
            release_date: movieData.release_date
          }
        );
      } else {
        // Create new record
        const initialCount = interactionType === 'view' ? 1 : 2;
        const score = this.calculateTrendingScore(initialCount, new Date().toISOString());
        
        return await databases.createDocument(
          appwriteConfig.databaseId,
          appwriteConfig.trendingCollectionId,
          'unique()',
          {
            movieId: movieId.toString(),
            title: movieData.title,
            poster_path: movieData.poster_path,
            vote_average: movieData.vote_average,
            release_date: movieData.release_date,
            overview: movieData.overview,
            viewCount: initialCount,
            trendingScore: score,
            createdAt: new Date().toISOString(),
            lastInteraction: new Date().toISOString()
          }
        );
      }
    } catch (error) {
      console.error('Error tracking movie interaction:', error);
      // Don't throw error to not break the main functionality
    }
  },

  // Calculate trending score based on views and recency
  calculateTrendingScore(viewCount, createdAt) {
    const now = new Date();
    const created = new Date(createdAt);
    const hoursSinceCreated = (now - created) / (1000 * 60 * 60);
    
    // Decay factor - newer interactions get higher scores
    const decayFactor = Math.exp(-hoursSinceCreated / 168); // 168 hours = 1 week half-life
    
    return Math.round(viewCount * decayFactor * 100) / 100;
  },

  // Get trending movies
  async getTrendingMovies(limit = 20) {
    try {
      // Check if trending collection exists and has data
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.trendingCollectionId,
        [
          Query.orderDesc('trendingScore'),
          Query.limit(limit)
        ]
      );
      return response.documents || [];
    } catch (error) {
      console.error('Error getting trending movies:', error);
      // Return empty array instead of throwing error
      return [];
    }
  },

  // Get trending movies from last 24 hours
  async getTodayTrending(limit = 10) {
    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.trendingCollectionId,
        [
          Query.greaterThan('lastInteraction', yesterday.toISOString()),
          Query.orderDesc('trendingScore'),
          Query.limit(limit)
        ]
      );
      return response.documents || [];
    } catch (error) {
      console.error('Error getting today trending:', error);
      // Return empty array instead of throwing error
      return [];
    }
  },

  // Clean up old trending data (call this periodically)
  async cleanupTrendingData() {
    try {
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      
      const oldRecords = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.trendingCollectionId,
        [
          Query.lessThan('lastInteraction', oneMonthAgo.toISOString()),
          Query.limit(100) // Process in batches
        ]
      );

      // Delete old records with low scores
      for (const record of oldRecords.documents) {
        if (record.trendingScore < 1) {
          await databases.deleteDocument(
            appwriteConfig.databaseId,
            appwriteConfig.trendingCollectionId,
            record.$id
          );
        }
      }
    } catch (error) {
      console.error('Error cleaning up trending data:', error);
    }
  }
};

export default client;