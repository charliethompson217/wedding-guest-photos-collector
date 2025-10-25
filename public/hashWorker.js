self.onmessage = async (e) => {
  importScripts('https://unpkg.com/xxhash-wasm/umd/xxhash-wasm.js');
  
  const file = e.data.file;
  const messageId = e.data.id;

  try {
    const { create64 } = await xxhash();
    const hash = create64();
    const chunkSize = 4 * 1024 * 1024;
    let offset = 0;

    while (offset < file.size) {
      const chunk = file.slice(offset, offset + chunkSize);
      const buffer = await chunk.arrayBuffer();
      hash.update(new Uint8Array(buffer));
      offset += chunkSize;
    }

    const digest = hash.digest().toString(16);
    self.postMessage({ id: messageId, hash: digest });
  } catch (error) {
    self.postMessage({ id: messageId, error: error.message });
  }
};