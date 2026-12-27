/** Each mounted publisher owns its value, even during an overlap on the same id. */
export function publications<T extends { id: string }>() {
  const entries = new Map<string, Map<symbol, T>>();
  const direct = Symbol();

  return {
    set(value: T, owner = direct) {
      let owners = entries.get(value.id);
      if (!owners) {
        owners = new Map();
        entries.set(value.id, owners);
      }
      const previous = owners.get(owner);
      if (previous && shallowEqual(previous, value)) return false;
      // Last change wins within an id. The id itself retains its original place.
      owners.delete(owner);
      owners.set(owner, value);
      return true;
    },
    remove(id: string, owner = direct) {
      const owners = entries.get(id);
      if (!owners?.delete(owner)) return false;
      if (!owners.size) entries.delete(id);
      return true;
    },
    current() {
      return Array.from(entries.values(), (owners) => {
        const values = Array.from(owners.values());
        return values[values.length - 1];
      });
    },
    clear: () => entries.clear(),
  };
}

function shallowEqual<T extends object>(a: T, b: T) {
  if (a === b) return true;
  const keys = Object.keys(a) as Array<keyof T>;
  return keys.length === Object.keys(b).length
    && keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]));
}
