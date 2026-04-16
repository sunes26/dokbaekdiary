import { openaiTranscribe } from './apiClient';

export async function transcribeAudio(audioUri: string): Promise<string> {
  return openaiTranscribe(audioUri, 'ko');
}
