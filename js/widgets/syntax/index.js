// Syntax package widgets (SPEC §7). Logic lives in DOM-free modules:
// minijava.js (Java-subset front end + runner), mutate.js (operators, strong/weak killing),
// grammar.js (BNF, derivations, coverage, recognizer, grammar mutation), xmlschema.js, smv.js.
import { mutationLab } from './lab.js';
import { bnfDeriver } from './deriver.js';
import { operatorGallery } from './gallery.js';
import { xmlMutator } from './xmlw.js';
import { fsmMutator } from './fsmw.js';
import { clauseMutantsWidget } from './clausew.js';

export default [mutationLab, bnfDeriver, operatorGallery, xmlMutator, fsmMutator, clauseMutantsWidget];
