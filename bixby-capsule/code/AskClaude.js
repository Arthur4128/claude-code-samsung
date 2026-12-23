import http from 'http';
import config from 'config';
import secret from 'secret';

export default function askClaude({ question }) {
  const response = http.postUrl(
    config.get('server.url') + '/ask',
    { question: String(question) },
    {
      format: 'json',
      passAsJson: true,
      returnHeaders: true, // also stops HTTP errors from throwing
      cacheTime: 0,
      timeoutMs: 29000,
      headers: { Authorization: 'Bearer ' + secret.get('home.token') },
    }
  );
  const answer = response && response.parsed && response.parsed.answer;
  return answer || 'I could not reach your server. Please check its address.';
}
