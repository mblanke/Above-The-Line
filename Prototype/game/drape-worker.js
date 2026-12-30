// Works out how the cloth of a coat is drawn (drape.js), off the main thread
import { plan } from './drape.js';
import { whole } from './pieces.js';
onmessage = ({ data: { id, cloth } }) => {
  const pulls = whole(plan(cloth));
  postMessage(
    { id, pulls },
    pulls.map(p => p.buffer),
  );
};
