// The Car Makers shelf, in the order it is shown. Each car has its own file in makers/.
// See makers-kit.js for the note on names and logos.
import mazdacxfive from './makers/mazdacxfive.js';
import mazdacxnine from './makers/mazdacxnine.js';
import mazdacxfifty from './makers/mazdacxfifty.js';
import mazdacxninety from './makers/mazdacxninety.js';
import mazdamxfive from './makers/mazdamxfive.js';
import mazdathree from './makers/mazdathree.js';
import benzgclass from './makers/benzgclass.js';
import benzsclass from './makers/benzsclass.js';
import benzamggt from './makers/benzamggt.js';
import benzgullwing from './makers/benzgullwing.js';
import bmwmthree from './makers/bmwmthree.js';
import bmwxfive from './makers/bmwxfive.js';
import bmwieight from './makers/bmwieight.js';
import bmwisetta from './makers/bmwisetta.js';
import chevycorvette from './makers/chevycorvette.js';
import chevycamaro from './makers/chevycamaro.js';
import chevysilverado from './makers/chevysilverado.js';
import chevytahoe from './makers/chevytahoe.js';
import porscheclassic from './makers/porscheclassic.js';
import ferrariforty from './makers/ferrariforty.js';
import lambocountach from './makers/lambocountach.js';
import mustang from './makers/mustang.js';
import bugattichiron from './makers/bugattichiron.js';
import nissangtr from './makers/nissangtr.js';
import toyotasupra from './makers/toyotasupra.js';
import mclarenpone from './makers/mclarenpone.js';

export const MAKERS = [
  // Mazda.
  mazdacxfive, mazdacxnine, mazdacxfifty, mazdacxninety, mazdamxfive, mazdathree,
  // Mercedes.
  benzgclass, benzsclass, benzamggt, benzgullwing,
  // BMW.
  bmwmthree, bmwxfive, bmwieight, bmwisetta,
  // Chevy.
  chevycorvette, chevycamaro, chevysilverado, chevytahoe,
  // Sports cars.
  porscheclassic, ferrariforty, lambocountach, mustang, bugattichiron, nissangtr, toyotasupra, mclarenpone,
].filter(Boolean);
