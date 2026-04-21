import { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
    const adminPath = '/dashboard';
    const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'yanamalatejaswaroop@gmail.com').toLowerCase().trim();

    const TMDB_GENRE_MAP = {
        28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
        80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family",
        14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
        9648: "Mystery", 10749: "Romance", 878: "Science Fiction",
        10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western",
    };

    // Auth state
    const [user, setUser] = useState(() => {
        const stored = localStorage.getItem('qs_user');
        return stored ? JSON.parse(stored) : null;
    });
    const [token, setToken] = useState(() => localStorage.getItem('qs_token') || null);

    const [isAdmin, setIsAdmin] = useState(false);
    const [shows, setShows] = useState([]);
    const [favoriteMovies, setFavoriteMovies] = useState([]);
    const [showAuthModal, setShowAuthModal] = useState(false);

    const image_base_url = import.meta.env.VITE_TMDB_IMAGE_BASE_URL;
    const location = useLocation();
    const navigate = useNavigate();

    // Helper: auth header
    const authHeader = useCallback(() => ({
        Authorization: `Bearer ${token}`
    }), [token]);

    // Login handler
    const login = (userData, jwtToken) => {
        setUser(userData);
        setToken(jwtToken);
        localStorage.setItem('qs_user', JSON.stringify(userData));
        localStorage.setItem('qs_token', jwtToken);
    };

    // Logout handler
    const logout = () => {
        setUser(null);
        setToken(null);
        setIsAdmin(false);
        setFavoriteMovies([]);
        localStorage.removeItem('qs_user');
        localStorage.removeItem('qs_token');
        navigate('/');
    };

    const normalizeNowPlayingMovie = (movie) => ({
        ...movie,
        _id: String(movie.id),
        runtime: movie.runtime || 0,
        genres: (movie.genre_ids || []).map((genreId) => ({
            id: genreId,
            name: TMDB_GENRE_MAP[genreId] || "Unknown",
        })),
        hasShows: false,
    });

    const fetchShows = async () => {
        try {
            const { data } = await axios.get('/api/show/all');
            if (data.success) {
                if (Array.isArray(data.shows) && data.shows.length > 0) {
                    setShows(data.shows.map((movie) => ({ ...movie, hasShows: true })));
                    return;
                }
                const nowPlayingResponse = await axios.get('/api/show/now-playing');
                if (nowPlayingResponse.data?.success) {
                    setShows((nowPlayingResponse.data.movies || []).map(normalizeNowPlayingMovie));
                } else {
                    setShows([]);
                }
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchFavoriteMovies = async () => {
        if (!token) return;
        try {
            const { data } = await axios.get('/api/user/favorites', { headers: authHeader() });
            if (data.success) {
                setFavoriteMovies(data.movies);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchIsAdmin = () => {
        if (!user) { setIsAdmin(false); return; }
        const adminUser = user.email?.toLowerCase().trim() === ADMIN_EMAIL;
        setIsAdmin(adminUser);
        if (!adminUser && location.pathname.startsWith(adminPath)) {
            navigate('/');
            toast.error('You are not authorized to access admin dashboard');
        }
    };

    useEffect(() => { fetchShows(); }, []);

    useEffect(() => {
        if (user) {
            fetchIsAdmin();
            fetchFavoriteMovies();
        } else {
            setIsAdmin(false);
            setFavoriteMovies([]);
        }
    }, [user, location.pathname]);

    const value = {
        axios,
        user, token, login, logout,
        authHeader,
        isAdmin,
        shows,
        favoriteMovies, fetchFavoriteMovies,
        image_base_url,
        showAuthModal, setShowAuthModal,
        navigate,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};

export const useAppContext = () => useContext(AppContext);
