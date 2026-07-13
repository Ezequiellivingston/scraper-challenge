import * as readline from 'readline';
import { SearchFilters } from '../models/Document';

const SECTOR_OPTIONS: Record<string, string> = {
  '1': 'MINERIA',
  '2': 'ELECTRICIDAD',
  '3': 'HIDROCARBUROS',
  '8': 'PESQUERIA',
  '9': 'INDUSTRIA',
};

function createInterface(): readline.Interface {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

function ask(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

export async function promptFilters(): Promise<SearchFilters> {
  const rl = createInterface();

  console.log('');
  console.log('=== Filtros de busqueda (dejar vacio para omitir) ===');
  console.log('');

  const nroExpediente = await ask(
    rl,
    '  Numero de expediente: '
  );

  const administrado = await ask(
    rl,
    '  Administrado: '
  );

  const unidadFiscalizable = await ask(
    rl,
    '  Unidad fiscalizable: '
  );

  console.log('  Sector:');
  console.log('    (1) MINERIA');
  console.log('    (2) ELECTRICIDAD');
  console.log('    (3) HIDROCARBUROS');
  console.log('    (8) PESQUERIA');
  console.log('    (9) INDUSTRIA');
  const sectorOption = await ask(rl, '  Seleccione sector [1-9]: ');
  const sector = SECTOR_OPTIONS[sectorOption] || '';

  const nroResolucionApelacion = await ask(
    rl,
    '  Nro. Resolucion de Apelacion: '
  );

  rl.close();

  console.log('');

  return {
    nroExpediente: nroExpediente || undefined,
    administrado: administrado || undefined,
    unidadFiscalizable: unidadFiscalizable || undefined,
    sector: sector || undefined,
    nroResolucionApelacion: nroResolucionApelacion || undefined,
  };
}
