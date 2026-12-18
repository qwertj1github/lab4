import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditor} from '../src/editor.js';

test('После изменения создаётся отдельный мастер-класс', async () => {
  const editor = createEditor(), log = [];
  const send = (url, method) => log.push([url,method]);
  editor.edit(7);
  await editor.save(send, {});
  await editor.save(send, {});
  assert.deepEqual(log,[['/masterclasses/7','PUT'],['/masterclasses','POST']]);
});
test('Отмена сбрасывает выбор', async () => {
  const editor = createEditor();
  editor.edit(4);
  editor.clear();
  await editor.save((url, method) => assert.equal(method,'POST'), {});
});
test('При ошибке сохранения можно повторить изменение', async () => {
  const editor = createEditor();
  editor.edit(2);
  await assert.rejects(editor.save(async () => {throw Error('409');}, {}));
  assert.equal(editor.id,2);
});
