# CineMatch | Movie Recommendation Engine
A full-stack collaborative filtering movie recommendation system built as a B.Tech semester project.

---

## 🚀 Project Overview
CineMatch predicts movies a user might enjoy based on historical user preferences. It leverages a Machine Learning model trained on the **MovieLens 100K** dataset using **User-Based Collaborative Filtering** and **Cosine Similarity**, backed by a relational MySQL database, a Java Spring Boot REST API, and a clean responsive frontend interface.

---

## 🛠️ Tech Stack
* **Programming Language:** Python, Java (Spring Boot)
* **Machine Learning:** Pandas, NumPy, Scikit-learn (MAE: `0.7766`)
* **Database:** MySQL & Spring Data JPA
* **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
* **Version Control:** Git & GitHub

---

## 📂 Project Architecture
```text
movie-recommendation-engine/
│
├── backend/               # Java Spring Boot Application
│   ├── src/main/java/     # Controllers, Entities, Repositories
│   └── src/main/resources/# application.properties (MySQL connection)
│
├── frontend/              # Web Interface
│   ├── index.html         # Main UI
│   ├── style.css          # Styling (Dark theme UI)
│   └── app.js             # API Integration & DOM rendering
│
├── ml/                    # Machine Learning Pipeline
│   └── recommendation_model.py # Collaborative filtering & database sync
│
└── dataset/               # Processed MovieLens 100K CSVs