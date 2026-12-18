export function createEditor() {
  let id = null;
  return {
    get id() { return id; },
    edit(value) { id = value; },
    clear() { id = null; },
    async save(call, data) {
      const target = id;
      await call(target === null ? '/masterclasses' : '/masterclasses/' + target,
        target === null ? 'POST' : 'PUT', data);
      id = null;
    }
  };
}
