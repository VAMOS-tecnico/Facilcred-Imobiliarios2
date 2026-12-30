import handler from '@tanstack/react-start/server-entry';

// Somente o Worker conhece a origem lógica. A ponte confere rota, sessão e permissão.
function resource(name) {
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(name))
    throw new TypeError('Invalid ArpoFlow resource');
  return name;
}

function appData(binding) {
  const call = (path, init) => {
    if (!binding) return Promise.resolve(new Response(null, { status: 503 }));
    return binding.fetch('https://app-data.internal' + path, init);
  };
  const post = (path, body) => call(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return Object.freeze({
    session: () => call('/auth/session'),
    collection: (name, page) => {
      const query = page ? '?' + new URLSearchParams({ limit: page.limit ?? 50, offset: page.offset ?? 0 }) : '';
      return call('/collections/' + resource(name) + query);
    },
    availability: (name, sku) => post('/connectors/' + resource(name) + '/availability', { sku }),
    slots: name => call('/reservations/' + resource(name) + '/slots'),
    submit: (name, body) => post('/forms/' + resource(name) + '/submit', body),
    book: (name, body) => post('/reservations/' + resource(name) + '/book', body),
  });
}

export default {
  fetch(request, env, ctx) {
    // Dynamic Workers fornece capacidades por chamada. Um ZIP local também pode
    // receber um Service Binding ARPOFLOW configurado pelo proprietário.
    const arpoflow = ctx?.props?.arpoflow ?? env?.ARPOFLOW;
    return handler.fetch(request, { context: { arpoflow, appData: appData(arpoflow) } });
  },
};
