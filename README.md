# Wedding Photos Gallery App

A React app using AWS Amplify for uploading and viewing wedding photos/videos. Users upload files (with duplicate checks), view a gallery, and open media in a modal with navigation. Supports images and videos.

It prevents duplicates by computing hashes for files in a Web Worker.

It scales infinitely via AWS S3 for storage, and direct client uploads with pre-signed URLs.