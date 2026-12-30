const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const cache = new Map();
function load(filename) {
 const resolved = path.resolve(filename);
 if (cache.has(resolved)) return cache.get(resolved);
 const result = {};
 cache.set(resolved, result);
 const code = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText;
 new Function('exports', 'require', code)(result, id => {
  if (id.endsWith('.css')) return {};
  if (id === 'react' && resolved.endsWith('registrationRecords.ts')) return { ...React, useSyncExternalStore: (_, snapshot) => snapshot() };
  if (!id.startsWith('.')) return require(id);
  const target = path.resolve(path.dirname(resolved), id);
  return load(fs.existsSync(`${target}.tsx`) ? `${target}.tsx` : `${target}.ts`);
 });
 return result;
}

const { customerList2Data } = load('src/data/customerList2.ts');
const requests = new Set(customerList2Data.map(customer => customer.fields['Source Form No']));
assert.equal(requests.size, customerList2Data.length);
for (const customer of customerList2Data) {
 const linked = customer.activity.filter(event => event.relatedRecord?.module === 'customer-registration');
 assert.equal(linked.length, 1);
 assert.equal(linked[0].relatedRecord.id, customer.fields['Source Form No']);
 assert.equal(linked[0].at, customer.fields['Requested Date']);
 assert.ok(requests.has(linked[0].relatedRecord.id));
}
const target = customerList2Data.find(customer => customer.fields['Source Form No'] === 'RC-002489');
assert.equal(target.id, 'C005942');
const { ActivityLog, formatDate } = load('src/components/ActivityLog.tsx');
const markup = renderToStaticMarkup(React.createElement(ActivityLog, { entries: target.activity }));
assert.ok(markup.includes('?view=customer-registration&amp;request=RC-002489'));
assert.ok(markup.includes('Open customer registration RC-002489'));
assert.equal(formatDate('2026-12-09'), '09-Dec-2026');
assert.equal(formatDate('2026-12-09T18:30:00Z'), '10-Dec-2026 01:30');
assert.equal(formatDate(''), '—');

// Navigation keeps ordinary clicks in-app and retains browser modifier behavior.
let opened;
const navigation = {};
const code = ts.transpileModule(fs.readFileSync('src/registrationNavigation.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText;
new Function('exports', 'require', code)(navigation, id => id === 'react' ? { ...React, useContext: () => request => { opened = request; } } : require(id));
const link = navigation.RegistrationLink({ requestId: 'RC-002489' });
let prevented = false;
link.props.onClick({ button: 0, preventDefault: () => { prevented = true; } });
assert.equal(opened, 'RC-002489');
assert.equal(prevented, true);
opened = undefined;
link.props.onClick({ button: 0, ctrlKey: true, preventDefault: () => assert.fail('Modified link clicks must stay native') });
assert.equal(opened, undefined);

// Profile and registration edits share the same session record, keyed by request.
const store = load('src/registrationRecords.ts');
store.saveRegistrationCustomer({ ...target, attachments: [{ id: 'test', name: 'test.pdf', type: 'PDF', size: 1, url: 'data:application/pdf;base64,AA==', uploadedBy: 'Test', uploadedAt: '2026-12-18T00:00:00Z' }] });
assert.equal(store.useRegistrationCustomers().customers.find(customer => customer.fields['Source Form No'] === 'RC-002489').attachments[0].id, 'test');
assert.equal(target.attachments, undefined);
const sameCustomer = customerList2Data.filter(customer => customer.id === 'C005945');
assert.equal(sameCustomer.length, 2);
store.saveRegistrationCustomer({ ...sameCustomer[0], fields: { ...sameCustomer[0].fields, Remarks: 'Test change' } });
assert.notEqual(store.useRegistrationCustomers().customers.find(customer => customer.fields['Source Form No'] === sameCustomer[1].fields['Source Form No']).fields.Remarks, 'Test change');
console.log('Passed: request identity, linked activity, in-app/native navigation, Phnom Penh dates, shared attachments, and separate requests for the same customer.');
