import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, Image, TextInput, TouchableOpacity, 
  Alert, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';

export default function App() {
  const [image, setImage] = useState(null);
  const [resizedImage, setResizedImage] = useState(null);
  const [resizedImage2, setResizedImage2] = useState(null);
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [loading, setLoading] = useState(false);

  // 1. PICK IMAGE
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false, // False so we get the ORIGINAL full size to resize
      quality: 1,
    });

    if (!result.canceled) {
      const selectedAsset = result.assets[0];
      setImage(selectedAsset.uri);
      setResizedImage(null); // Reset previous resize
      
      // Auto-fill current dimensions
      setWidth(selectedAsset.width.toString());
      setHeight(selectedAsset.height.toString());
    }
  };


  // 2. RESIZE FUNCTION
  const resizeImage = async () => {
    const w = parseInt(width);
    const h = parseInt(height);

    if (isNaN(w) || isNaN(h)) {
      Alert.alert('Error', 'Please enter valid numbers for width and height.');
      return;
    }

    setLoading(true);
    try {
      // The Magic: ImageManipulator changes the dimensions
      const manipResult = await ImageManipulator.manipulateAsync(
        image,
        [{ resize: { width: w, height: h } }],
        { compress: 1, format: ImageManipulator.SaveFormat.PNG }
      );
      
      setResizedImage(manipResult.uri);
    } catch (error) {
      Alert.alert('Error', 'Failed to resize image.');
      console.log(error);
    } finally {
      setLoading(false);
    }
  };




   const resizeImage2 = async () => {
    const w = parseInt(width);
    const h = parseInt(height);

    if (isNaN(w) || isNaN(h)) {
      Alert.alert('Error', 'Please enter valid numbers for width and height.');
      return;
    }

    setLoading(true);
    try {
      // The Magic: ImageManipulator changes the dimensions
      const manipResult = await ImageManipulator.manipulateAsync(
        image,
        [{ resize: { width: w, height: h } }],
        { compress: 1, format: ImageManipulator.SaveFormat.PNG }
      );
      
      setResizedImage2(manipResult.uri);
    } catch (error) {
      Alert.alert('Error', 'Failed to resize image.');
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  // 3. DOWNLOAD/SAVE FUNCTION
  const saveToGallery = async () => {
    if (!resizedImage) return;

    // ── WEB ───────────────────────────────────────────────
    if (Platform.OS === 'web') {
      try {
        const response = await fetch(resizedImage);
        const blob     = await response.blob();
        const url      = URL.createObjectURL(blob);
        const link     = document.createElement('a');
        link.href      = url;
        link.download  = `resized_image.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        Alert.alert('Success ', 'Image downloaded!');
      } catch (error) {
        Alert.alert('Error', error.message);
      }
      return;
    }

    // ── MOBILE ────────────────────────────────────────────
    try {

      // Step 1 — false = photos only, no audio permission
      const { status } = await MediaLibrary.requestPermissionsAsync(false);

      console.log('Permission status:', status); // check in terminal

      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied ',
          'Go to Settings → Apps → Expo Go → Permissions → Storage → Allow'
        );
        return;
      }

      // Step 2 — Save image as asset
      const asset = await MediaLibrary.createAssetAsync(resizedImage);
      console.log('Asset created:', asset);

      // Step 3 — Create album (Android needs this)
      if (Platform.OS === 'android') {
        try {
          await MediaLibrary.createAlbumAsync('ResizedImages', asset, false);
          console.log('Album created ');
        } catch (albumErr) {
          // Album error is non-critical — image is still saved
          console.log('Album note:', albumErr.message);
        }
      }

      Alert.alert('Success ', 'Image saved to gallery! Check ResizedImages album.');

    } 
    catch (error) {
      console.error('Full error:', error);
      Alert.alert('Error', error.message); // shows exact problem
    }
  };



  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{flex: 1}}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.header}>Image Resizer</Text>

        {/* --- UPLOAD BOX --- */}
        <TouchableOpacity onPress={pickImage} style={styles.uploadBox}>
          {image ? (
            <Image source={{ uri: image }} style={styles.image} />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="cloud-upload-outline" size={48} color="#666" />
              <Text style={styles.placeholderText}>Tap to Upload Image</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* --- CONTROLS (Only show if image is uploaded) --- */}
        {image && (
          <View style={styles.controls}>
            <Text style={styles.subHeader}>Target Dimensions (px)</Text>
            
            <View style={styles.inputRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Width</Text>
                <TextInput 
                  style={styles.input} 
                  value={width} 
                  onChangeText={setWidth} 
                  keyboardType="numeric" 
                  placeholder="Width"
                />
              </View>
              <Text style={styles.x}>X</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Height</Text>
                <TextInput 
                  style={styles.input} 
                  value={height} 
                  onChangeText={setHeight} 
                  keyboardType="numeric" 
                  placeholder="Height"
                />
              </View>
            </View>

            <TouchableOpacity style={styles.actionBtn} onPress={resizeImage}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>Resize Image</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* --- RESULT & DOWNLOAD --- */}
        {resizedImage && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>Preview:</Text>
            <Image 
              source={{ uri: resizedImage }} 
              style={[styles.resultImage, { aspectRatio: parseInt(width) / parseInt(height) }]} 
            />
            
            <TouchableOpacity style={styles.downloadBtn} onPress={saveToGallery}>
              <Ionicons name="download-outline" size={24} color="#fff" style={{marginRight: 8}} />
              <Text style={styles.btnText}>Save to Gallery</Text>
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#F2F4F8',
    alignItems: 'center',
    minHeight: '100%',
  },
  header: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2D3436',
    marginBottom: 20,
  },
  // Upload Box Styles
  uploadBox: {
    width: '100%',
    height: 250,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#DFE6E9',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain', // Changed to contain so you can see the full original
  },
  placeholder: {
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 10,
    color: '#636E72',
    fontWeight: '600',
  },
  
  // Controls Styles
  controls: {
    width: '100%',
    marginTop: 30,
  },
  subHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#636E72',
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  inputGroup: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: '#B2BEC3',
    marginBottom: 5,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#fff',
    height: 50,
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2D3436',
    borderWidth: 1,
    borderColor: '#DFE6E9',
  },
  x: {
    paddingHorizontal: 15,
    paddingBottom: 12, // Align with input text
    fontSize: 20,
    fontWeight: 'bold',
    color: '#B2BEC3',
  },
  actionBtn: {
    backgroundColor: '#6C5CE7',
    height: 55,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#6C5CE7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  btnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  // Result Styles
  resultContainer: {
    width: '100%',
    marginTop: 40,
    alignItems: 'center',
    paddingBottom: 40,
  },
  resultTitle: {
    alignSelf: 'flex-start',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  resultImage: {
    width: 200, 
    maxHeight: 300,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 20,
  },
  downloadBtn: {
    flexDirection: 'row',
    backgroundColor: '#00B894',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
    alignItems: 'center',
    shadowColor: "#00B894",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});








































