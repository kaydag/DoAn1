// Giống backend/src/services/barcode.ts — kiểm tra ngay trên trình duyệt để báo lỗi A1 tức thì

// Bỏ khoảng trắng và gạch nối khi người dùng nhập tay
export function normalizeBarcode(input: string): string {
  return input.replace(/[\s-]/g, '')
}

// Kiểm tra EAN-8 / EAN-13 theo checksum GS1 (mod 10)
export function isValidEan(code: string): boolean {
  if (!/^(\d{8}|\d{13})$/.test(code)) return false
  const digits = [...code].map(Number)
  const check = digits.pop()!
  // Trọng số 3 và 1 xen kẽ, tính từ chữ số sát chữ số kiểm tra
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === check
}
