/* The line drawings of the stall menu. Original artwork, one colour each except the coin and the gem. */
const A={
 shoe:"<path d=\"M7.9 19.8C5.6 16.6 4.6 13.4 4.6 10.6a7.4 7.4 0 0 1 14.8 0c0 2.8-1 6-3.3 9.2l-2.9-1.2c1.9-2.8 2.7-5.4 2.7-7.7a3.9 3.9 0 0 0-7.8 0c0 2.3.8 4.9 2.7 7.7z\"/><path d=\"M6.4 9.2h.01M17.6 9.2h.01M8.7 5.9h.01M15.3 5.9h.01M6.7 12.8h.01M17.3 12.8h.01\" stroke-width=\"1.5\"/>",
 go:"<path d=\"M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5\"/>",
 back:"<path d=\"M14.5 5.5 8 12l6.5 6.5\"/>",
 foal:"<path d=\"M12 20.2S4 15.6 4 9.9A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.3c0 5.7-8 10.3-8 10.3z\"/><path d=\"M12 16.4s-3.2-1.9-3.2-4.1a1.7 1.7 0 0 1 3.2-.9 1.7 1.7 0 0 1 3.2.9c0 2.2-3.2 4.1-3.2 4.1z\"/>",
 paw:"<path d=\"M12 12.2c-2.9 0-5 2.9-5 4.9 0 1.7 1.4 2.5 2.9 2.1 1.4-.4 2.8-.4 4.2 0 1.5.4 2.9-.4 2.9-2.1 0-2-2.1-4.9-5-4.9z\"/><ellipse cx=\"5.3\" cy=\"11.2\" rx=\"1.5\" ry=\"2\"/><ellipse cx=\"9.4\" cy=\"7\" rx=\"1.6\" ry=\"2.2\"/><ellipse cx=\"14.6\" cy=\"7\" rx=\"1.6\" ry=\"2.2\"/><ellipse cx=\"18.7\" cy=\"11.2\" rx=\"1.5\" ry=\"2\"/>",
 brush:"<path d=\"M3.8 11.5h16.4v2.7a2.3 2.3 0 0 1-2.3 2.3H6.1a2.3 2.3 0 0 1-2.3-2.3zM7 11.5V9.2A3.7 3.7 0 0 1 10.7 5.5h2.6A3.7 3.7 0 0 1 17 9.2v2.3M6.8 16.5V20M10.3 16.5V20M13.7 16.5V20M17.2 16.5V20\"/>",
 mail:"<rect x=\"3.5\" y=\"6\" width=\"17\" height=\"12.5\" rx=\"2\"/><path d=\"m4.2 7.3 7.8 6 7.8-6\"/>",
 set:"<path d=\"M4 7h8.5M17 7h3M4 17h3M11.5 17H20\"/><circle cx=\"14.7\" cy=\"7\" r=\"2.3\"/><circle cx=\"9.2\" cy=\"17\" r=\"2.3\"/>",
 swap:"<path d=\"M4 8.5h14.5M15 5l3.5 3.5L15 12M20 15.5H5.5M9 12l-3.5 3.5L9 19\"/>",
 heart:"<path d=\"M12 20S4 15.4 4 9.7a4.3 4.3 0 0 1 8-2.3 4.3 4.3 0 0 1 8 2.3C20 15.4 12 20 12 20z\"/>",
 star:"<path d=\"m12 2.8 2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1L7.5 14 2.8 9.5l6.4-.8z\"/>",
 lead:"<path d=\"M7 20v-4.5C5.2 14.2 4.6 12 5.5 9.7L7.8 5l1.5 2c3 .3 5.2 1.9 6.3 4.3l2.5 3.8c.5.7.2 1.7-.6 2l-1.3.4c-.6.2-1.3 0-1.7-.4l-1.7-1.4c-.8.8-1.2 1.9-1.1 3.1V20\"/><path d=\"M17.5 7.5h4M19.5 5.5v4\"/>",
 whistle:"<path d=\"M3.5 13.5a5 5 0 1 0 9.7-1.6l7.8-2.2V7H8.5a5 5 0 0 0-5 5zM12.5 7V4.5M16.5 3.5l.7-1M19 4.7l1.2-.7\"/><circle cx=\"8.5\" cy=\"13.5\" r=\"1.5\"/>",
 book:"<path d=\"M12 6.8C10 5.2 7.2 4.7 3.8 5.2v13c3.4-.5 6.2 0 8.2 1.6 2-1.6 4.8-2.1 8.2-1.6v-13c-3.4-.5-6.2 0-8.2 1.6zM12 6.8v13\"/>",
 plus:"<path d=\"M12 5v14M5 12h14\"/>",
 coin:"<circle cx=\"16\" cy=\"16\" r=\"15\" fill=\"#e9a927\" stroke=\"#9c6a12\" stroke-width=\"1.4\"/><circle cx=\"16\" cy=\"16\" r=\"11.3\" fill=\"#f7c948\" stroke=\"#c98d1b\" stroke-width=\"1.2\"/><path d=\"M11.4 21v-5.6a4.6 4.6 0 0 1 9.2 0V21\" fill=\"none\" stroke=\"#a56d0c\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M8 10.5a9.5 9.5 0 0 1 6-4.3\" fill=\"none\" stroke=\"#fff3c4\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".85\"/>",
 gem:"<path d=\"M9 4.5h14l6.5 8.5L16 29 2.5 13z\" fill=\"#ef4fa6\" stroke=\"#9e1f63\" stroke-width=\"1.3\" stroke-linejoin=\"round\"/><path d=\"M2.5 13h27M9 4.5l3.8 8.5 3.2-8.5 3.2 8.5L23 4.5M12.8 13 16 29l3.2-16\" fill=\"none\" stroke=\"#ffc2e2\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><path d=\"m6 12 3-5.5\" stroke=\"#fff\" stroke-width=\"1.3\" stroke-linecap=\"round\" opacity=\".8\"/>",
 saddle:"<path d=\"M3.5 6.5c1.8 0 2.8 1.2 3.5 2.8.8 1.7 2.2 2.3 4.5 2.3h2.2c2 0 3-1.1 3.3-3.6h2.5c.2 4.3-1.2 7-4.7 8.3-1 .4-1.3.9-1.3 1.7v2.5h-3V18c0-.9-.4-1.4-1.5-1.9C5.5 14.4 3.5 11 3.5 6.5z\"/>",
 info:"<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 11.3v5M12 7.8h.01\"/>",
};
export const icon=(k,c='i')=>'<svg class="'+c+'" viewBox="0 0 '+(k==='coin'||k==='gem'?'32 32':'24 24')+'" aria-hidden="true">'+A[k]+'</svg>';
