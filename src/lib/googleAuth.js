import { google } from 'googleapis';

export function getGoogleSheetsClient(readonly = false) {
  const client_email = process.env.GOOGLE_CLIENT_EMAIL;
  const private_key = process.env.GOOGLE_PRIVATE_KEY
    ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : '';

  if (!client_email || !private_key) {
    throw new Error('Google Sheets credentials are not configured in environment variables.');
  }

  const scopes = readonly
    ? ['https://www.googleapis.com/auth/spreadsheets.readonly']
    : ['https://www.googleapis.com/auth/spreadsheets'];

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email,
      private_key,
    },
    scopes,
  });

  return google.sheets({ version: 'v4', auth });
}
