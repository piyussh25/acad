# Use an official Python runtime as a parent image
FROM python:3.9-slim-buster

# Set the working directory in the container
WORKDIR /app

# Install ffmpeg and other necessary system dependencies
# This is crucial for yt-dlp and frame extraction
RUN apt-get update && apt-get install -y \
    ffmpeg \
    git \
    && rm -rf /var/lib/apt/lists/*

# Copy the current working directory contents into the container at /app
COPY . /app

# Install any needed packages specified in requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Make port 5000 available to the world outside this container
EXPOSE 5000

# Run the application using Gunicorn
# The command to run your Flask app with Gunicorn
# 'app:app' means 'from app.py import app'
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "app:app"]