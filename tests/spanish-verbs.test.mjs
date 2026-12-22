import assert from 'node:assert/strict';
import { test } from 'node:test';

import { verbForm } from '../tools/spanish-verbs.mjs';

const CASES = {
  infinitive: 'querer/querer ir/ir',
  present: 'quiero/querer canta/cantar amas/amar compara/comparar espera/esperar vivimos/vivir muere/morir vamos/ir ven/ver siente/sentir nada/nadar cuidas/cuidar entiendo/entender mando/mandar',
  preterite: 'canté/cantar miró/mirar busqué/buscar comí/comer sintió/sentir tuve/tener dijeron/decir hizo/hacer quise/querer fui/ser cayó/caer amaron/amar di/dar',
  imperfect: 'cantaba/cantar quería/querer moría/morir era/ser íbamos/ir estaban/estar',
  future: 'cantaré/cantar podrás/poder será/ser haré/hacer diré/decir',
  conditional: 'querría/querer podría/poder sería/ser cantarían/cantar',
  subjunctive: 'quiera/querer muera/morir cante/cantar dejes/dejar vaya/ir tenga/tener olvides/olvidar diga/decir',
  'imperfect subjunctive': 'cantara/cantar quisiera/querer fuera/ser pudiera/poder tuviera/tener estuviera/estar muriera/morir',
  imperative: 'ven/venir haz/hacer di/decir venid/venir cantad/cantar',
  'past participle': 'amado/amar perdida/perder hecho/hacer roto/romper vuelto/volver muerto/morir caído/caer',
  gerund: 'cantando/cantar muriendo/morir cayendo/caer entendiendo/entender yendo/ir',
  'imperative + pronoun': 'dime/decir bésame/besar quédate/quedar vete/ir vámonos/ir',
  'infinitive + pronoun': 'besarte/besar decírselo/decir irme/ir',
  'gerund + pronoun': 'mirándome/mirar',
};

for (const [label, forms] of Object.entries(CASES)) {
  test(`${label} forms are recognised`, () => {
    for (const pair of forms.split(' ')) assert.equal(verbForm(...pair.split('/')), label, pair);
  });
}
