import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';

type Heard = { type: 'partial' | 'final'; text: string } | { type: 'idle' } | { type: 'novoice' };

/** Turns speech into text for the guide. */
export function useVoice(send: (m: Heard) => void) {
  useSpeechRecognitionEvent('result', (e) => {
    const text = e.results[0]?.transcript ?? '';
    if (text) send({ type: e.isFinal ? 'final' : 'partial', text });
  });
  useSpeechRecognitionEvent('end', () => send({ type: 'idle' }));
  useSpeechRecognitionEvent('error', (e) =>
    send({ type: e.error === 'not-allowed' ? 'novoice' : 'idle' })
  );

  return async (on: boolean) => {
    if (!on) return ExpoSpeechRecognitionModule.stop();
    try {
      const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!granted) return send({ type: 'novoice' });
      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: true,
        continuous: true,
        addsPunctuation: true,
      });
    } catch {
      send({ type: 'idle' });
    }
  };
}
