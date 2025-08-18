from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os
import subprocess
from pptx import Presentation
from pptx.util import Inches
import re
import yt_dlp
import cv2
from skimage.metrics import structural_similarity as ssim
import numpy as np
import comtypes.client

app = Flask(__name__)
CORS(app, resources={r"/generate": {"origins": "*"}})

UPLOAD_FOLDER = 'videos'
SLIDES_FOLDER = 'slides'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(SLIDES_FOLDER, exist_ok=True)

def download_video(url):
    with yt_dlp.YoutubeDL() as ydl:
        info = ydl.extract_info(url, download=False)
        video_id = info.get('id', 'default_video_id')

    ydl_opts = {
        'format': 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
        'outtmpl': os.path.join(UPLOAD_FOLDER, f'{video_id}.mp4'),
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([url])
    return os.path.join(UPLOAD_FOLDER, f'{video_id}.mp4')

def extract_frames(video_path):
    video_id = os.path.splitext(os.path.basename(video_path))[0]
    slides_dir = os.path.join(SLIDES_FOLDER, video_id)
    os.makedirs(slides_dir, exist_ok=True)
    
    # Delete existing frames
    for file in os.listdir(slides_dir):
        os.remove(os.path.join(slides_dir, file))

    command = [
        'ffmpeg',
        '-i', video_path,
        '-vf', 'fps=1/2',  # Extract one frame every 2 seconds
        os.path.join(slides_dir, 'frame-%03d.png')
    ]
    subprocess.run(command, check=True)
    return slides_dir

def are_images_similar(image_path1, image_path2, threshold=0.85):
    img1 = cv2.imread(image_path1)
    img2 = cv2.imread(image_path2)
    
    if img1 is None or img2 is None:
        return False

    # Resize images to a standard size for consistent comparison
    img1 = cv2.resize(img1, (800, 600))
    img2 = cv2.resize(img2, (800, 600))

    gray1 = cv2.cvtColor(img1, cv2.COLOR_BGR2GRAY)
    gray2 = cv2.cvtColor(img2, cv2.COLOR_BGR2GRAY)
    
    score, _ = ssim(gray1, gray2, full=True)
    
    return score > threshold

def convert_ppt_to_pdf(ppt_path):
    powerpoint = comtypes.client.CreateObject("Powerpoint.Application")
    powerpoint.Visible = 1

    presentation = powerpoint.Presentations.Open(ppt_path)
    pdf_path = os.path.splitext(ppt_path)[0] + '.pdf'
    presentation.SaveAs(pdf_path, 32)  # 32 is the PDF format
    presentation.Close()
    powerpoint.Quit()
    return pdf_path

@app.route('/generate', methods=['POST'])
def generate_endpoint():
    data = request.get_json()
    youtube_url = data.get('url')
    output_format = data.get('format', 'pptx')

    if not youtube_url:
        return jsonify({'error': 'YouTube URL is required'}), 400

    try:
        video_path = download_video(youtube_url)
        slides_dir = extract_frames(video_path)
        
        image_files = sorted([os.path.join(slides_dir, f) for f in os.listdir(slides_dir) if f.endswith('.png')])
        
        if not image_files:
            return jsonify({'error': 'Could not extract frames from the video'}), 500

        unique_slides = [image_files[0]]
        for i in range(1, len(image_files)):
            if not are_images_similar(unique_slides[-1], image_files[i]):
                unique_slides.append(image_files[i])

        prs = Presentation()
        prs.slide_width = Inches(16)
        prs.slide_height = Inches(9)

        for image_path in unique_slides:
            slide_layout = prs.slide_layouts[6]  # Blank layout
            slide = prs.slides.add_slide(slide_layout)
            slide.shapes.add_picture(image_path, Inches(0), Inches(0), width=prs.slide_width, height=prs.slide_height)

        ppt_path = os.path.join(SLIDES_FOLDER, f'{os.path.basename(slides_dir)}.pptx')
        prs.save(ppt_path)

        if output_format == 'pdf':
            pdf_path = convert_ppt_to_pdf(os.path.abspath(ppt_path))
            return send_file(pdf_path, as_attachment=True)
        else:
            return send_file(ppt_path, as_attachment=True)

    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)