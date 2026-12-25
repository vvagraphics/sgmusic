const fs = require('fs');
const admin = require('firebase-admin');
const { Parser } = require('json2csv');

const serviceAccount = require('./firebase-admin-key.json');

if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}

const db = admin.firestore();

async function exportToCSV() {
  console.log('🚀 Fetching songs from Firestore...');
  
  try {
    const snapshot = await db.collection('songs').get();
    
    if (snapshot.empty) {
      console.log('⚠️ No songs found in the collection.');
      return;
    }

    const songs = snapshot.docs.map(doc => {
      const data = doc.data();
      
      // Handle the tags array safely. 
      // We join them with a semicolon ';' instead of a comma so it doesn't conflict with CSV commas.
      let tagsString = '';
      if (Array.isArray(data.tags)) {
        tagsString = data.tags.join('; ');
      } else if (typeof data.tags === 'string') {
        tagsString = data.tags;
      }

      return {
        id: data.id || doc.id,
        title: data.title || '',
        artist: data.artist || '',
        genre: data.genre || '', // This is a long string in your example
        tags: tagsString,        // Separated by semicolons for clean spreadsheet reading
        albumArt: data.albumArt || '',
        audioUrl: data.audioUrl || '',
        uploadedAt: data.uploadedAt?.toDate ? data.uploadedAt.toDate().toISOString() : (data.uploadedAt || '')
      };
    });

    // Explicitly define columns for json2csv
    const fields = ['id', 'title', 'artist', 'genre', 'tags', 'albumArt', 'audioUrl', 'uploadedAt'];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(songs);

    fs.writeFileSync('./songs_audit.csv', csv);
    console.log(`\n✅ Export complete! Total songs exported: ${songs.length}`);
    console.log('📁 Open "songs_audit.csv" in Excel or Google Sheets to check your genres and tags.');
    
  } catch (error) {
    console.error('❌ Error exporting collection:', error);
  }
}

exportToCSV();