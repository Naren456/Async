import client from '../client';
import { ENDPOINTS } from '../endpoints';

export const UploadNote = async (formData) => {
  try {
    const response = await client.post(ENDPOINTS.NOTES.UPLOAD, formData, {
      timeout: 120000, // PDFs take longer than the default 15s on a slow connection
      headers: {
        'Content-Type': undefined,
      },
      transformRequest: (data, headers) => {
        return data;
      },
    });
    return response.data;
  } catch (error) {
    console.error('UploadNote Error:', error.response?.data || error.message);
    throw error.response?.data || { message: 'Failed to upload note' };
  }
};

export const DeleteNote = async (noteId) => {
  try {
    const response = await client.delete(ENDPOINTS.NOTES.BY_ID(noteId));
    return response.data;
  } catch (error) {
    console.error('DeleteNote Error:', error.response?.data || error.message);
    throw error.response?.data || { message: 'Failed to delete note' };
  }
};
