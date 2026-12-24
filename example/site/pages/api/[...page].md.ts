import { textPages } from 'footprint-docs/starlight';
import { reference } from '../../reference.ts';

export const { getStaticPaths, GET } = textPages(reference);
