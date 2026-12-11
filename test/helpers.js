// Fake customer area: a `fetch` replacement, so no test touches the network.
export function fakeFetch({
  high = 0.28,
  low = 0.2,
  total = 1234.5,
  daily = 8.2,
  status = 200,
} = {}) {
  const calls = [];
  const impl = async (url, options = {}) => {
    calls.push({ url, options });
    const path = new URL(url).pathname.replace(/^\/api/, '');
    const answer = (body, code = status) => ({
      ok: code < 400,
      status: code,
      json: async () => body,
    });
    if (path === '/auth/login') return answer({ token: 'secret-token' });
    if (path === '/tariffs') return answer({ high, low });
    if (path === '/consumption') return answer({ total_kwh: total, daily_kwh: daily });
    return answer({}, 404);
  };
  impl.calls = calls;
  return impl;
}
