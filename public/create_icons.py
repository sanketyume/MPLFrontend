from PIL import Image, ImageDraw, ImageFont

def create_icon(size, filename):
    # Create image with slate blue background
    img = Image.new('RGB', (size, size), color='#1e293b')
    draw = ImageDraw.Draw(img)
    
    # Calculate text size and position
    text = "CP"
    font_size = size // 3
    
    # Use default font
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", font_size)
    except:
        font = ImageFont.load_default()
    
    # Get text bounding box using textbbox
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    
    # Center text
    x = (size - text_width) // 2 - bbox[0]
    y = (size - text_height) // 2 - bbox[1]
    
    # Draw text
    draw.text((x, y), text, fill='white', font=font)
    
    # Save image
    img.save(filename, 'PNG')
    print(f"Created {filename}")

# Create icons
create_icon(192, 'icon-192x192.png')
create_icon(512, 'icon-512x512.png')
print("Icons created successfully!")
