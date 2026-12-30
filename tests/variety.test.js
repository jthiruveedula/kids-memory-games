// Every game but jam, whose levels are shared out over the variety-jam-*.test.js files.
import { PROBLEM, variety } from './variety.js';

for (const id of Object.keys(PROBLEM)) if (id !== 'jam') variety(id);
