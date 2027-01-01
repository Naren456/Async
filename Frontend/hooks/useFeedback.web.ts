import { Asset } from 'expo-asset';

// expo-audio creates its <audio> element during render, which breaks static export:
// `Audio` does not exist while pages are rendered in Node. Create it on first play instead.
let sound: HTMLAudioElement | undefined;

async function playSuccessSound() {
  try {
    sound ??= new window.Audio(Asset.fromModule(require('../assets/sounds/success.wav')).uri);
    sound.currentTime = 0;
    await sound.play();
  } catch (error) {
    console.log('Error playing sound:', error);
  }
}

const useFeedback = () => ({ playSuccessSound });

export default useFeedback;
