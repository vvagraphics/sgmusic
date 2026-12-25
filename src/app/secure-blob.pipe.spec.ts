import { SecureImagePipe } from './secure-blob.pipe';

describe('SecureImagePipe', () => {
  it('create an instance', () => {
    const pipe = new SecureImagePipe();
    expect(pipe).toBeTruthy();
  });
});
