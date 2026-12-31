/* CalculadorasPY — cálculos (funciona en el navegador y en Node para las pruebas).
   Cifras vigentes y su fuente: ver PARAMETROS. Actualizar cada julio (salario mínimo). */
(function (raiz) {
  const PARAMETROS = {
    vigencia: "julio 2026",
    salarioMinimo: 3044000,          // Decreto 6225/2026, desde el 01/07/2026
    jornalMinimo: 117077,
    ipsObrero: 0.09,                 // aporte del trabajador al IPS
    ipsPatronal: 0.165,              // aporte del empleador al IPS
    irpUmbral: 80000000,             // Ley 6380/2019, art. 62
    irpTramos: [[50000000, 0.08], [150000000, 0.09], [Infinity, 0.10]],  // art. 69
    iva: { general: 0.10, reducida: 0.05 }                               // art. 90
  };

  const redondear = x => Math.round(x);

  // Aguinaldo: doceava parte de las remuneraciones del año (Código del Trabajo, art. 243)
  function aguinaldo(remuneraciones) {
    const total = remuneraciones.reduce((a, b) => a + (Number(b) || 0), 0);
    return { total, aguinaldo: redondear(total / 12) };
  }
  function aguinaldoSimple(salarioMensual, meses) {
    const m = Math.max(0, Math.min(12, Number(meses) || 0));
    return aguinaldo(Array(Math.floor(m)).fill(salarioMensual).concat(m % 1 ? [salarioMensual * (m % 1)] : []));
  }

  // Salario neto: bruto menos el 9 % de IPS (el aguinaldo no lleva aporte)
  function salarioNeto(bruto) {
    const ips = redondear(bruto * PARAMETROS.ipsObrero);
    const patronal = redondear(bruto * PARAMETROS.ipsPatronal);
    return { bruto, ips, neto: bruto - ips, patronal, costoEmpleador: bruto + patronal };
  }

  // IRP-RSP por tramos sobre la renta neta (Ley 6380, art. 69)
  function irpPorTramos(rentaNeta) {
    let base = 0, impuesto = 0;
    const detalle = [];
    for (const [tope, tasa] of PARAMETROS.irpTramos) {
      if (rentaNeta > base) {
        const porcion = Math.min(rentaNeta, tope) - base;
        detalle.push({ desde: base, hasta: Math.min(rentaNeta, tope), tasa, impuesto: redondear(porcion * tasa) });
        impuesto += porcion * tasa;
      }
      base = tope;
    }
    return { impuesto: redondear(impuesto), detalle };
  }

  // sueldoAnual: lo cobrado en relación de dependencia SIN aguinaldo (el aporte de IPS se resta solo, art. 63)
  // honorarios: lo facturado SIN IVA; deducciones: gastos con factura a tu nombre (art. 64)
  function irp({ sueldoAnual = 0, conIPS = true, honorarios = 0, otros = 0, deducciones = 0 }) {
    const aporteIPS = conIPS ? redondear(sueldoAnual * PARAMETROS.ipsObrero) : 0;
    const rentaBruta = sueldoAnual - aporteIPS + honorarios + otros;
    const obligado = rentaBruta > PARAMETROS.irpUmbral;
    const rentaNeta = Math.max(0, rentaBruta - deducciones);
    const t = irpPorTramos(rentaNeta);
    return { aporteIPS, rentaBruta, obligado, rentaNeta, impuesto: obligado ? t.impuesto : 0, impuestoSiObligado: t.impuesto,
             detalle: t.detalle, faltaParaCero: rentaNeta, tasaEfectiva: rentaBruta > 0 && obligado ? t.impuesto / rentaBruta : 0 };
  }

  // IVA: monto con IVA incluido o sin IVA
  function iva(monto, tasa = 0.10, incluido = true) {
    if (incluido) {
      const imp = redondear(monto * tasa / (1 + tasa));   // 10 %: total/11 · 5 %: total/21
      return { base: monto - imp, iva: imp, total: monto };
    }
    const imp = redondear(monto * tasa);
    return { base: monto, iva: imp, total: monto + imp };
  }

  // Préstamo con cuota fija (sistema francés): cuota = P·i / (1 − (1+i)^−n), con i = tasa anual / 12
  function prestamo(capital, tasaAnual, meses) {
    const i = tasaAnual / 12, n = Math.max(1, Math.round(meses));
    const cuota = i ? capital * i / (1 - Math.pow(1 + i, -n)) : capital / n;
    const tabla = [];
    let saldo = capital;
    for (let k = 1; k <= n; k++) {
      const interes = saldo * i, amort = cuota - interes;
      saldo = Math.max(0, saldo - amort);
      tabla.push({ n: k, cuota: redondear(cuota), interes: redondear(interes), capital: redondear(amort), saldo: redondear(saldo) });
    }
    return { cuota: redondear(cuota), totalPagado: redondear(cuota * n), totalIntereses: redondear(cuota * n - capital), tabla };
  }

  // Ahorro: monto inicial + aporte mensual con interés compuesto mensual
  function ahorro(inicial, mensual, tasaAnual, anios) {
    const i = tasaAnual / 12, n = Math.round(anios * 12);
    const f = Math.pow(1 + i, n);
    const total = inicial * f + (i ? mensual * (f - 1) / i : mensual * n);
    const aportado = inicial + mensual * n;
    return { total: redondear(total), aportado: redondear(aportado), intereses: redondear(total - aportado) };
  }

  const api = { PARAMETROS, aguinaldo, aguinaldoSimple, salarioNeto, irpPorTramos, irp, iva, prestamo, ahorro };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.CPY = api;
})(typeof window !== "undefined" ? window : globalThis);
