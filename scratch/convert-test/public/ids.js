// Unique ID generator for Builder Nodes
export function generateNodeId() {
    // 10-char alphanumeric nanoid-style id (starts with a letter so it's always a valid CSS identifier)
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const alphanum = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = chars[Math.floor(Math.random() * chars.length)];
    for (let i = 1; i < 10; i++) {
        result += alphanum[Math.floor(Math.random() * alphanum.length)];
    }
    return result;
}
