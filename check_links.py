import pandas as pd
import requests
from concurrent.futures import ThreadPoolExecutor, as_completed

# 1. Load your CSV file
try:
    df = pd.read_csv('songs_audit.csv')
except FileNotFoundError:
    print("Error: 'songs_audit.csv' not found. Make sure this script is in the same folder.")
    exit()

# 2. Extract unique image URLs to minimize unnecessary network traffic
unique_urls = df['albumArt'].dropna().unique()
print(f"Found {len(df)} total rows and {len(unique_urls)} unique image URLs to check.\n")

broken_urls = {}

def check_url(url):
    try:
        # Use HEAD request first because it's fast and doesn't download the image data
        response = requests.head(url, timeout=5, allow_redirects=True)
        
        # Some servers block HEAD requests; fallback to GET if forbidden or not allowed
        if response.status_code in [403, 405]:
            response = requests.get(url, timeout=5, allow_redirects=True)
            
        if response.status_code != 200:
            return url, f"Status Code: {response.status_code}"
    except requests.exceptions.RequestException as e:
        return url, f"Connection Error: {type(e).__name__}"
    return url, None

# 3. Check URLs concurrently using up to 20 workers
print("Checking links... Please wait...")
with ThreadPoolExecutor(max_workers=20) as executor:
    futures = {executor.submit(check_url, url): url for url in unique_urls}
    for future in as_completed(futures):
        url, error_message = future.result()
        if error_message:
            broken_urls[url] = error_message

# 4. Map the broken links back to the original songs and save a report
if broken_urls:
    df['Error_Status'] = df['albumArt'].map(broken_urls)
    broken_df = df[df['Error_Status'].notna()][['id', 'title', 'artist', 'albumArt', 'Error_Status']]
    
    print(f"\n❌ Found {len(broken_df)} song rows with broken or missing image links!")
    
    # Save the output report
    broken_df.to_csv('broken_images_report.csv', index=False)
    print("Saved the list of broken links to 'broken_images_report.csv'.")
else:
    print("\n✅ All image links are live and working perfectly!")