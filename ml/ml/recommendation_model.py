
import os
import pandas as pd
import mysql.connector
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.metrics import mean_absolute_error


# Load datasets
train = pd.read_csv("dataset/train.csv")
test = pd.read_csv("dataset/test.csv")
movies = pd.read_csv("dataset/movies.csv")


# Connect to MySQL
connection = mysql.connector.connect(
    host="localhost",
    user="root",
    password=os.getenv("DB_PASSWORD"),
    database="movie_recommendation"
)

cursor = connection.cursor()


# Create user-item rating matrix
rating_matrix = train.pivot_table(
    index="user_id",
    columns="movie_id",
    values="rating"
).fillna(0)


# Calculate user similarity
user_similarity = cosine_similarity(rating_matrix)


# Calculate average rating for each user
user_means = train.groupby("user_id")["rating"].mean()


# Predict rating for a user and movie
def predict_rating(user_id, movie_id):

    if user_id not in rating_matrix.index:
        return train["rating"].mean()

    if movie_id not in rating_matrix.columns:
        return train["rating"].mean()

    user_index = rating_matrix.index.get_loc(user_id)

    similarities = user_similarity[user_index]

    similar_users = similarities.argsort()[-20:][::-1]

    weighted_sum = 0
    similarity_sum = 0

    for index in similar_users:

        other_user = rating_matrix.index[index]

        if other_user == user_id:
            continue

        rating = rating_matrix.iloc[index][movie_id]

        if rating > 0:

            other_mean = user_means[other_user]

            deviation = rating - other_mean

            weighted_sum += similarities[index] * deviation

            similarity_sum += abs(similarities[index])

    user_mean = user_means[user_id]

    if similarity_sum == 0:
        return user_mean

    prediction = user_mean + (weighted_sum / similarity_sum)

    return max(1, min(5, prediction))


# Test rating prediction
print(
    "Predicted rating:",
    round(predict_rating(1, 50), 2)
)


# Evaluate model using test dataset
actual = []
predicted = []

for _, row in test.iterrows():

    prediction = predict_rating(
        int(row["user_id"]),
        int(row["movie_id"])
    )

    actual.append(row["rating"])
    predicted.append(prediction)


mae = mean_absolute_error(actual, predicted)

print("\nModel Evaluation")
print("MAE:", round(mae, 4))


# Generate top N recommendations for a user
def recommend_movies(user_id, top_n=10):

    if user_id not in rating_matrix.index:
        return []

    rated_movies = set(
        train[train["user_id"] == user_id]["movie_id"]
    )

    predictions = []

    for movie_id in rating_matrix.columns:

        if movie_id not in rated_movies:

            prediction = predict_rating(
                user_id,
                movie_id
            )

            predictions.append((movie_id, prediction))

    predictions.sort(
        key=lambda x: x[1],
        reverse=True
    )

    return predictions[:top_n]


# Generate recommendations for all users
print("\nGenerating recommendations for all users...")

# Clear previous recommendations
cursor.execute("DELETE FROM recommendations")

all_users = rating_matrix.index.tolist()

total_users = len(all_users)

for count, user_id in enumerate(all_users, start=1):

    recommendations = recommend_movies(user_id)

    for movie_id, prediction in recommendations:

        cursor.execute(
            """
            INSERT INTO recommendations
            (user_id, movie_id, predicted_rating)
            VALUES (%s, %s, %s)
            """,
            (
                int(user_id),
                int(movie_id),
                round(float(prediction), 2)
            )
        )

    print(
        f"Processed User {user_id} "
        f"({count}/{total_users})"
    )


# Save recommendations to MySQL
connection.commit()

cursor.close()
connection.close()


print("\nModel Evaluation")
print("MAE:", round(mae, 4))

print("\nRecommendations successfully generated and saved!")
print("Total users processed:", total_users)
