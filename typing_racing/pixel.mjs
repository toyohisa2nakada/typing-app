/*
色を指定して1ドットのピクセル画像を作成する
*/
export function build_pixel(color) {
    const wh = [1, 1];
    const canvas = document.createElement("canvas");
    canvas.width = wh[0];
    canvas.height = wh[1];
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, ...wh);
    return canvas.toDataURL("image/png");
}
