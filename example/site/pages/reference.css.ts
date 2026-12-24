import look from 'footprint-docs/reference.css?raw';

export const GET = () => new Response(look, { headers: { 'content-type': 'text/css; charset=utf-8' } });
