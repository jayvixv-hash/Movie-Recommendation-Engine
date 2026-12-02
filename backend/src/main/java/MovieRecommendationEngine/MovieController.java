
package MovieRecommendationEngine;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/movies")
public class MovieController {

    private final MovieRepository movieRepository;
    private final TmdbService tmdbService;

    public MovieController(
            MovieRepository movieRepository,
            TmdbService tmdbService) {
        this.movieRepository = movieRepository;
        this.tmdbService = tmdbService;
    }

    @GetMapping
    public List<Movie> getAllMovies() {
        return movieRepository.findAll();
    }

    @GetMapping("/recommendations/{userId}")
    public List<RecommendationView> getRecommendations(
            @PathVariable Integer userId) {
        return movieRepository.findRecommendationsByUserId(userId);
    }

    @GetMapping("/{movieId}/poster")
    public String getMoviePoster(@PathVariable Integer movieId) {

        Movie movie = movieRepository.findById(movieId)
                .orElse(null);

        if (movie == null) {
            return "";
        }

        String posterUrl = tmdbService.getPosterUrl(
                movie.getTitle(),
                movie.getReleaseDate()
        );

        return posterUrl == null ? "" : posterUrl;
    }

    @GetMapping("/{movieId}/details")
    public Map<String, Object> getMovieDetails(
            @PathVariable Integer movieId) {

        Movie movie = movieRepository.findById(movieId)
                .orElse(null);

        if (movie == null) {
            return Map.of("error", "Movie not found");
        }

        JsonNode details = tmdbService.getMovieDetails(movie.getTitle());

        if (details == null) {
            return Map.of("error", "Movie details unavailable");
        }

        String posterPath = details.path("poster_path").asText("");

        String posterUrl = posterPath.isEmpty()
                ? ""
                : "https://image.tmdb.org/t/p/w500" + posterPath;

        return Map.of(
                "movieId", movie.getMovieId(),
                "title", movie.getTitle(),
                "releaseDate", movie.getReleaseDate() == null ? "" : movie.getReleaseDate(),
                "genres", extractGenres(details),
                "overview", details.path("overview").asText("Synopsis unavailable."),
                "posterUrl", posterUrl
        );
    }
    private List<String> extractGenres(JsonNode details) {
    List<String> genres = new java.util.ArrayList<>();

    for (JsonNode genre : details.path("genres")) {
        genres.add(genre.path("name").asText());
    }

    return genres;
}
}
