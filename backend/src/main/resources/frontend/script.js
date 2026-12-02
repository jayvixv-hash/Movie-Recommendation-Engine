
const userIdInput = document.getElementById("userId");
const recommendButton = document.getElementById("recommendButton");
const recommendationsContainer = document.getElementById("recommendations");
const message = document.getElementById("message");

const catalogueContainer = document.getElementById("catalogue");
const movieSearch = document.getElementById("movieSearch");

const detailsModal = document.getElementById("movieDetailsModal");
const closeDetailsButton = document.getElementById("closeDetails");
const detailsPoster = document.getElementById("detailsPoster");
const detailsTitle = document.getElementById("detailsTitle");
const detailsYear = document.getElementById("detailsYear");
const detailsGenres = document.getElementById("detailsGenres");
const detailsOverview = document.getElementById("detailsOverview");

let allMovies = [];

const posterCache = new Map();

const priorityQueue = [];
const normalQueue = [];

let activeRequests = 0;
const MAX_REQUESTS = 6;

function processPosterQueue() {
    while (activeRequests < MAX_REQUESTS) {
        const job = priorityQueue.shift() || normalQueue.shift();

        if (!job) {
            break;
        }

        activeRequests++;

        fetch(`http://localhost:8080/api/movies/${job.movieId}/poster`)
            .then(response => {
                if (!response.ok) {
                    throw new Error("Poster request failed.");
                }
                return response.text();
            })
            .then(url => job.resolve(url.trim()))
            .catch(error => {
                console.error("Poster error:", error);
                job.resolve("");
            })
            .finally(() => {
                activeRequests--;
                processPosterQueue();
            });
    }
}

function getPosterUrl(movieId, priority = false) {
    if (posterCache.has(movieId)) {
        return posterCache.get(movieId);
    }

    const posterPromise = new Promise(resolve => {
        const job = { movieId, resolve };

        if (priority) {
            priorityQueue.push(job);
        } else {
            normalQueue.push(job);
        }

        processPosterQueue();
    });

    posterCache.set(movieId, posterPromise);

    return posterPromise;
}

function addPoster(card, movie, priority = false) {
    const posterContainer = document.createElement("div");
    posterContainer.className = "poster-container";

    const poster = document.createElement("img");
    poster.className = "movie-poster";
    poster.alt = `${movie.title} poster`;
    poster.hidden = true;

    const placeholder = document.createElement("div");
    placeholder.className = "poster-placeholder";
    placeholder.textContent = "Loading poster...";

    posterContainer.appendChild(poster);
    posterContainer.appendChild(placeholder);
    card.appendChild(posterContainer);

    async function loadPoster() {
        if (posterContainer.dataset.loaded === "true") {
            return;
        }

        posterContainer.dataset.loaded = "true";

        const url = await getPosterUrl(movie.movieId, priority);

        if (!url) {
            placeholder.textContent = "Poster unavailable";
            return;
        }

        poster.onload = function() {
            poster.hidden = false;
            placeholder.hidden = true;
        };

        poster.onerror = function() {
            poster.hidden = true;
            placeholder.textContent = "Poster unavailable";
        };

        poster.src = url;
    }

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    observer.disconnect();
                    loadPoster();
                }
            });
        }, {
            rootMargin: "250px"
        });

        observer.observe(posterContainer);
    } else {
        loadPoster();
    }
}

function makeCardClickable(card, movie) {
    card.style.cursor = "pointer";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `View details for ${movie.title}`);

    card.addEventListener("click", function() {
        openMovieDetails(movie.movieId);
    });

    card.addEventListener("keydown", function(event) {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openMovieDetails(movie.movieId);
        }
    });
}

async function openMovieDetails(movieId) {
    detailsModal.hidden = false;
    document.body.style.overflow = "hidden";

    detailsPoster.src = "";
    detailsPoster.alt = "Loading movie poster";
    detailsTitle.textContent = "Loading movie details...";
    detailsYear.textContent = "";
    detailsGenres.innerHTML = "";
    detailsOverview.textContent = "Please wait...";

    try {
        const response = await fetch(
            `http://localhost:8080/api/movies/${movieId}/details`
        );

        if (!response.ok) {
            throw new Error("Unable to load movie details.");
        }

        const movie = await response.json();

        detailsTitle.textContent = movie.title || "Unknown title";

        detailsYear.textContent = movie.releaseDate
            ? new Date(movie.releaseDate + "T00:00:00").getFullYear()
            : "Release year unavailable";

        detailsPoster.src = movie.posterUrl || "";
        detailsPoster.alt = `${movie.title} poster`;

        detailsPoster.onerror = function() {
            detailsPoster.removeAttribute("src");
            detailsPoster.alt = "Poster unavailable";
        };

        detailsGenres.innerHTML = "";

        if (Array.isArray(movie.genres) && movie.genres.length > 0) {
            movie.genres.forEach(genre => {
                const genreTag = document.createElement("span");
                genreTag.className = "genre-tag";
                genreTag.textContent = genre;
                detailsGenres.appendChild(genreTag);
            });
        } else {
            detailsGenres.textContent = "Genres unavailable";
        }

        detailsOverview.textContent =
            movie.overview || "No overview available for this movie.";

    } catch (error) {
        detailsTitle.textContent = "Unable to load movie details";
        detailsOverview.textContent =
            "Please check your backend connection and try again.";

        console.error("Movie details error:", error);
    }
}

function closeMovieDetails() {
    detailsModal.hidden = true;
    document.body.style.overflow = "";
}

closeDetailsButton.addEventListener("click", closeMovieDetails);

detailsModal.addEventListener("click", function(event) {
    if (event.target === detailsModal) {
        closeMovieDetails();
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape" && !detailsModal.hidden) {
        closeMovieDetails();
    }
});

recommendButton.addEventListener("click", getRecommendations);

userIdInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        getRecommendations();
    }
});

async function getRecommendations() {
    const userId = userIdInput.value.trim();

    if (!userId || Number(userId) < 1 || !Number.isInteger(Number(userId))) {
        message.textContent = "Please enter a valid User ID.";
        return;
    }

    message.textContent = "Finding your recommendations...";
    recommendationsContainer.innerHTML = "";

    try {
        const response = await fetch(
            `http://localhost:8080/api/movies/recommendations/${userId}`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch recommendations.");
        }

        const movies = await response.json();

        if (movies.length === 0) {
            message.textContent = "No recommendations found for this User ID.";
            return;
        }

        message.textContent = `Found ${movies.length} recommendations!`;

        movies.forEach(movie => {
            const movieCard = document.createElement("div");
            movieCard.className = "movie-card";

            const title = document.createElement("h3");
            title.textContent = movie.title;

            const movieId = document.createElement("p");
            movieId.textContent = `Movie ID: ${movie.movieId}`;

            const rating = document.createElement("p");
            rating.className = "rating";
            rating.textContent =
                `Predicted Rating: ${Number(movie.predictedRating).toFixed(2)} / 5`;

            movieCard.appendChild(title);
            movieCard.appendChild(movieId);
            movieCard.appendChild(rating);

            makeCardClickable(movieCard, movie);

            recommendationsContainer.appendChild(movieCard);

            addPoster(movieCard, movie, true);
        });

    } catch (error) {
        message.textContent =
            "Could not connect to the backend. Make sure Spring Boot is running.";

        console.error(error);
    }
}

async function loadMovieCatalogue() {
    try {
        const response = await fetch("http://localhost:8080/api/movies");

        if (!response.ok) {
            throw new Error("Failed to load movies.");
        }

        allMovies = await response.json();

        displayMovies(allMovies);

    } catch (error) {
        catalogueContainer.textContent =
            "Unable to load movies. Please check the backend connection.";

        console.error(error);
    }
}

function displayMovies(movies) {
    catalogueContainer.innerHTML = "";

    if (movies.length === 0) {
        catalogueContainer.textContent = "No movies found.";
        return;
    }

    movies.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card";

        const title = document.createElement("h3");
        title.textContent = movie.title;

        const movieId = document.createElement("p");
        movieId.textContent = `Movie ID: ${movie.movieId}`;

        card.appendChild(title);
        card.appendChild(movieId);

        makeCardClickable(card, movie);

        catalogueContainer.appendChild(card);

        addPoster(card, movie);
    });
}

movieSearch.addEventListener("input", function() {
    const searchText = movieSearch.value.toLowerCase().trim();

    const filteredMovies = allMovies.filter(movie =>
        movie.title.toLowerCase().includes(searchText)
    );

    displayMovies(filteredMovies);
});

loadMovieCatalogue();
