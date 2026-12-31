(function () {
  const $ = id => document.getElementById(id);
  alCambiar($("f"), () => {
    const s = num($("sal")), r = CPY.salarioNeto(s), i = CPY.irp({ sueldoAnual: s * 12 });
    $("res").textContent = s ? gs(r.neto) : "–";
    $("tAgu").textContent = gs(CPY.aguinaldoSimple(s, 12).aguinaldo);
    $("tIps").textContent = gs(r.ips);
    $("tIrp").textContent = i.obligado ? "Depende de tus gastos" : "No te toca";
  });
})();
