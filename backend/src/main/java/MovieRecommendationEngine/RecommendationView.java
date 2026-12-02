package MovieRecommendationEngine;

public interface RecommendationView {

    Integer getMovieId();

    String getTitle();

    Double getPredictedRating();
}
