// Cypress loads this file before every spec.
import { installGuards } from './guards';
import { installStrictQueries } from './strict-queries';

installGuards();
installStrictQueries();
