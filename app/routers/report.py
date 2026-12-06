"""
Report Router: Implements POST /api/report/pdf and GET /api/report/pdf
Generates an agronomic decision advisory PDF report using ReportLab.
"""

import io
import zipfile
from datetime import datetime
from typing import Optional, Dict, Any, List
from xml.sax.saxutils import escape as xml_escape
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from app.services.decision_engine import compute_farmer_recommendations
from app.services.fertilizer_service import calculate_fertilizer_plan

router = APIRouter(prefix="/api/report", tags=["Report Generator"])

class ReportRequest(BaseModel):
    farmer_name: Optional[str] = "Farmer"
    location: Optional[str] = None
    location_name: Optional[str] = None
    lat: Optional[float] = 12.9716
    lon: Optional[float] = 77.5946
    acres: Optional[float] = None
    land_acres: Optional[float] = 3.0
    budget_inr: Optional[float] = 65000.0
    irrigation: Optional[str] = "drip"
    soil_n: Optional[float] = 85.0
    soil_p: Optional[float] = 45.0
    soil_k: Optional[float] = 42.0
    soil_ph: Optional[float] = 6.5
    soil_type: Optional[str] = "Clay Loam"
    temperature: Optional[float] = 26.5
    humidity: Optional[float] = 65.0
    rainfall: Optional[float] = 950.0
    season: Optional[str] = None
    top_crops: Optional[list] = []


def _resolve_report_context(req: ReportRequest) -> Dict[str, Any]:
    loc_label = req.location or req.location_name or "Karnataka Farm Plot"
    acres = float(req.acres if req.acres and req.acres > 0 else (req.land_acres if req.land_acres and req.land_acres > 0 else 3.0))
    crops = list(req.top_crops or [])[:3]
    if not crops:
        rec = compute_farmer_recommendations(
            land_acres=acres,
            soil_n=float(req.soil_n or 85.0),
            soil_p=float(req.soil_p or 45.0),
            soil_k=float(req.soil_k or 42.0),
            soil_ph=float(req.soil_ph or 6.5),
            soil_type=str(req.soil_type or "Clay Loam"),
            irrigation=str(req.irrigation or "drip"),
            budget_inr=float(req.budget_inr or 65000.0),
            temp_c=float(req.temperature or 26.5),
            humidity=float(req.humidity or 65.0),
            rainfall_annual=float(req.rainfall or 950.0),
            lat=float(req.lat or 12.9716),
            lon=float(req.lon or 77.5946),
            season_override=req.season,
        )
        crops = rec.get("top_crops", [])[:3]

    top_crop_key = str((crops[0].get("crop") if crops else None) or "maize")
    fert = calculate_fertilizer_plan(
        crop=top_crop_key,
        soil_n=float(req.soil_n or 85.0),
        soil_p=float(req.soil_p or 45.0),
        soil_k=float(req.soil_k or 42.0),
        soil_ph=float(req.soil_ph or 6.5),
        land_acres=acres,
    )
    return {
        "loc": loc_label,
        "acres": acres,
        "crops": crops,
        "fert": fert,
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }

@router.post("/pdf")
async def generate_pdf_report(req: ReportRequest):
    """Generates an agronomic advisory PDF report and returns it as a binary stream."""
    try:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'TitleStyle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=18,
            textColor=colors.HexColor('#1b5e20'),
            spaceAfter=4
        )
        subtitle_style = ParagraphStyle(
            'SubTitleStyle',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=10,
            textColor=colors.HexColor('#558b2f'),
            spaceAfter=12
        )
        section_style = ParagraphStyle(
            'SectionStyle',
            parent=styles['Heading2'],
            fontName='Helvetica-Bold',
            fontSize=13,
            textColor=colors.HexColor('#2e7d32'),
            spaceBefore=10,
            spaceAfter=6
        )
        body_style = ParagraphStyle(
            'BodyStyle',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9,
            textColor=colors.HexColor('#2d3748'),
            spaceAfter=4
        )

        elements = []

        # 1. Header Banner
        elements.append(Paragraph("Farmer Decision Support Report", title_style))
        elements.append(Paragraph(f"Generated on {datetime.now().strftime('%d %B %Y, %I:%M %p')} | Precision Agronomic Advisory", subtitle_style))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#2e7d32'), spaceAfter=10))

        ctx = _resolve_report_context(req)
        acres = ctx["acres"]
        loc_str = ctx["loc"]
        fert_comm = ctx["fert"].get("commercial_fertilizers", {})
        split_d = ctx["fert"].get("split_doses", {})
        ub = split_d.get("basal", {}).get("urea_bags", 0)
        uv = split_d.get("vegetative", {}).get("urea_bags", 0)
        uf = split_d.get("flowering", {}).get("urea_bags", 0)

        # 2. Farm & Environmental Summary Table
        farm_data = [
            [
                Paragraph(f"<b>Location:</b> {loc_str} ({float(req.lat or 12.97):.4f}°N, {float(req.lon or 77.59):.4f}°E)", body_style),
                Paragraph(f"<b>Land Area:</b> {acres:.1f} Acres", body_style)
            ],
            [
                Paragraph(f"<b>Soil Type:</b> {req.soil_type} (pH: {float(req.soil_ph or 6.5):.1f})", body_style),
                Paragraph(f"<b>Seasonal Budget:</b> ₹{int(float(req.budget_inr or 65000)):,}", body_style)
            ],
            [
                Paragraph(f"<b>Soil N-P-K:</b> N: {float(req.soil_n or 85):.0f} | P: {float(req.soil_p or 45):.0f} | K: {float(req.soil_k or 42):.0f} kg/ha", body_style),
                Paragraph(f"<b>Irrigation Method:</b> {str(req.irrigation or 'drip').title()}", body_style)
            ],
            [
                Paragraph(f"<b>Weather:</b> Temp: {float(req.temperature or 26.5):.1f}°C | Humidity: {float(req.humidity or 65):.0f}%", body_style),
                Paragraph(f"<b>Annual Rainfall Est.:</b> {float(req.rainfall or 950):.0f} mm/year", body_style)
            ]
        ]
        farm_table = Table(farm_data, colWidths=[270, 270])
        farm_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f8e9')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#c5e1a5')),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e0e0e0')),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ]))
        elements.append(farm_table)
        elements.append(Spacer(1, 10))

        # 3. Top 3 Recommended Crops
        elements.append(Paragraph("Top 3 Recommended Crops (Agronomic & Financial Match)", section_style))
        crop_rows = [["Rank", "Crop Name", "Suitability", "Total Yield", "Total Cost", "Gross Revenue", "Net Profit", "Risk"]]

        top_3 = ctx["crops"]

        for idx, c in enumerate(top_3):
            cname = c.get("display_name") or c.get("name") or c.get("crop") or f"Crop #{idx+1}"
            tot_cost = c.get("total_cost_inr") or (float(c.get("cost_per_acre_inr", 15000)) * acres)
            crop_rows.append([
                f"#{idx+1}",
                str(cname),
                f"{float(c.get('suitability_pct', 50)):.1f}% ({c.get('fit_tier', 'Fit')})",
                f"{float(c.get('total_yield_qtl', 0)):.1f} qtl",
                f"₹{int(round(tot_cost)):,}",
                f"₹{int(round(c.get('total_revenue_inr', 0))):,}",
                f"₹{int(round(c.get('net_profit_inr', 0))):,}",
                str(c.get("risk_badge", c.get("risk_level", "Low")))
            ])

        crop_table = Table(crop_rows, colWidths=[30, 105, 80, 60, 68, 75, 75, 47])
        crop_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1b5e20')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.white),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE', (0,0), (-1,0), 8.5),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('ALIGN', (1,1), (1,-1), 'LEFT'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e0')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f7fafc')]),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ]))
        elements.append(crop_table)
        elements.append(Spacer(1, 10))

        # 4. Exact 50kg Commercial Fertilizer Schedule & Sources
        elements.append(Paragraph(f"Fertilizer Plan (50kg Commercial Bags · Total: ₹{int(fert_comm.get('total_cost_inr', 0)):,})", section_style))
        cal_data = [
            ["Stage", "Exact Bags (Basal + Veg + Flower = Total)", "Agronomic Action"],
            ["Basal (Day 0)", f"DAP: {fert_comm.get('dap_bags', 0)} | MOP: {split_d.get('basal', {}).get('mop_bags', 0)} | Urea: {ub}", "Incorporate into furrow before sowing (DAP N-credit subtracted)."],
            ["Vegetative (Day 30)", f"Urea: {uv} bags", "Top-dress after first mechanical weeding / irrigation."],
            ["Flowering (Day 60)", f"Urea: {uf} bags | MOP: {split_d.get('flowering', {}).get('mop_bags', 0)}", "Final split dose to support grain fill & potash immunity."],
        ]
        cal_table = Table(cal_data, colWidths=[105, 195, 240])
        cal_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#2e7d32')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.white),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE', (0,0), (-1,0), 8.5),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e0')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f7fafc')]),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ]))
        elements.append(cal_table)
        elements.append(Spacer(1, 12))

        # 5. Sources, Date Provenance & Limitations Footer
        elements.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#cbd5e0'), spaceAfter=6))
        elements.append(Paragraph(
            f"<b>Data Sources &amp; Dates ({ctx['generated_at']}):</b> Open-Meteo real-time forecast + 5-yr ERA5 archive; "
            "ISRIC SoilGrids 2.0 (250m) / user-verified NPK; Agmarknet &amp; local data/prices.csv benchmarks; "
            "ICAR Package-of-Practices cost &amp; 50kg bag standards.<br/>"
            "<b>Important Limitations:</b> Parametric risk bounds &amp; price projections are decision support estimates, "
            "not guaranteed harvest yields or futures contracts. Validate Soil Health Card values with KVK before major spend.",
            body_style
        ))

        doc.build(elements)
        pdf_bytes = buffer.getvalue()
        buffer.close()

        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=Farmer_Decision_Report.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")


@router.post("/csv")
async def generate_csv_report(req: ReportRequest):
    """Generates a complete tabular agronomic report (CSV) using exact recommendation & fertilizer data."""
    try:
        import csv
        ctx = _resolve_report_context(req)
        acres = ctx["acres"]
        fert_comm = ctx["fert"].get("commercial_fertilizers", {})
        split_d = ctx["fert"].get("split_doses", {})

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["AGROPROFIT AI - PRECISION AGRONOMIC & FINANCIAL DECISION REPORT"])
        writer.writerow(["Generated Date", ctx["generated_at"]])
        writer.writerow([])
        writer.writerow(["--- FARM & SOIL PARAMETERS ---"])
        writer.writerow(["Farmer Name", req.farmer_name or "Farmer"])
        writer.writerow(["Location", ctx["loc"]])
        writer.writerow(["Latitude / Longitude", f"{req.lat}, {req.lon}"])
        writer.writerow(["Land Size (Acres)", acres])
        writer.writerow(["Seasonal Budget (INR)", req.budget_inr])
        writer.writerow(["Irrigation Method", req.irrigation])
        writer.writerow(["Soil Type / pH", f"{req.soil_type} (pH {req.soil_ph})"])
        writer.writerow(["Soil NPK (kg/ha)", f"N={req.soil_n}, P={req.soil_p}, K={req.soil_k}"])
        writer.writerow(["Climate Snapshot", f"{req.temperature} C | {req.humidity}% RH | {req.rainfall} mm/yr"])
        writer.writerow([])

        writer.writerow(["--- TOP RECOMMENDED CROPS ---"])
        writer.writerow([
            "Rank", "Crop Name", "Fit Tier", "Suitability (%)", "Yield (Qtl/Acre)",
            "Total Yield (Qtl)", "Total Cost (INR)", "Modal Price (INR/Qtl)",
            "Gross Revenue (INR)", "Net Profit (INR)", "Risk Level", "Worst-to-Best Profit Range"
        ])
        for idx, c in enumerate(ctx["crops"], start=1):
            cname = c.get("display_name") or c.get("name") or c.get("crop") or f"Crop #{idx}"
            suit = float(c.get("suitability_pct", 50.0))
            ypa = float(c.get("yield_per_acre_qtl", c.get("expected_yield_qtl_per_acre", 15.0)))
            ytot = float(c.get("total_yield_qtl", round(ypa * acres, 1)))
            tcost = int(round(c.get("total_cost_inr", float(c.get("cost_per_acre_inr", 15000)) * acres)))
            price = int(round(c.get("unit_price_inr", c.get("current_price_inr", 3200))))
            rev = int(round(c.get("total_revenue_inr", ytot * price)))
            profit = int(round(c.get("net_profit_inr", rev - tcost)))
            rs = c.get("risk_scenarios", {})
            rng = rs.get("profit_range_label", "Not computed")
            writer.writerow([
                idx, cname, c.get("fit_tier", "Possible Fit"), f"{suit:.1f}%",
                ypa, ytot, tcost, price, rev, profit, c.get("risk_level", "Low"), rng
            ])

        writer.writerow([])
        writer.writerow(["--- FERTILIZER 50KG COMMERCIAL BAG PLAN ---"])
        writer.writerow(["Fertilizer", "Total Bags / Tons", "Basal (Day 0)", "Vegetative (Day 30)", "Flowering (Day 60)", "Cost (INR)"])
        writer.writerow(["DAP (18-46-0, 50kg)", fert_comm.get("dap_bags", 0), split_d.get("basal", {}).get("dap_bags", 0), 0, 0, fert_comm.get("dap_cost_inr", 0)])
        writer.writerow(["Urea (46-0-0, 50kg)", fert_comm.get("urea_bags", 0), split_d.get("basal", {}).get("urea_bags", 0), split_d.get("vegetative", {}).get("urea_bags", 0), split_d.get("flowering", {}).get("urea_bags", 0), fert_comm.get("urea_cost_inr", 0)])
        writer.writerow(["MOP (0-0-60, 50kg)", fert_comm.get("mop_bags", 0), split_d.get("basal", {}).get("mop_bags", 0), 0, split_d.get("flowering", {}).get("mop_bags", 0), fert_comm.get("mop_cost_inr", 0)])
        writer.writerow([])
        writer.writerow(["Data Sources", "Open-Meteo Weather, ISRIC SoilGrids 2.0, Agmarknet / data/prices.csv, ICAR Crop Economics, Kaggle Crop_recommendation.csv RF"])
        writer.writerow(["Limitations", "Advisory support only; parametric risk estimates use historical volatility and assume standard management."])

        csv_text = output.getvalue()
        output.close()
        return Response(
            content=csv_text,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=Farmer_Agronomic_Advisory_Report.csv"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"CSV export failed: {str(e)}")


@router.post("/docx")
async def generate_docx_report(req: ReportRequest):
    """Generates a valid Office Open XML (.docx) Farmer Decision Report with zero extra dependencies."""
    try:
        ctx = _resolve_report_context(req)
        acres = ctx["acres"]
        fert_comm = ctx["fert"].get("commercial_fertilizers", {})
        split_d = ctx["fert"].get("split_doses", {})

        lines: List[str] = [
            "AGROPROFIT AI — PRECISION AGRONOMIC & FINANCIAL DECISION REPORT",
            f"Generated: {ctx['generated_at']}",
            f"Farmer: {req.farmer_name or 'Farmer'} | Location: {ctx['loc']} ({req.lat}, {req.lon})",
            f"Land: {acres:.1f} Acres | Budget: INR {int(float(req.budget_inr or 65000)):,} | Irrigation: {req.irrigation}",
            f"Soil: {req.soil_type} | pH {req.soil_ph} | N={req.soil_n}, P={req.soil_p}, K={req.soil_k} kg/ha",
            f"Weather: {req.temperature} C | Humidity {req.humidity}% | Rainfall {req.rainfall} mm/yr",
            "",
            "TOP RECOMMENDED CROPS:",
        ]
        for idx, c in enumerate(ctx["crops"], start=1):
            cname = c.get("display_name") or c.get("name") or c.get("crop")
            rs = c.get("risk_scenarios", {})
            lines.append(
                f"#{idx} {cname} [{c.get('fit_tier', 'Fit')}] — Suitability: {float(c.get('suitability_pct', 0)):.1f}%, "
                f"Yield: {float(c.get('total_yield_qtl', 0)):.1f} qtl, Cost: INR {int(round(c.get('total_cost_inr', 0))):,}, "
                f"Revenue: INR {int(round(c.get('total_revenue_inr', 0))):,}, Net Profit: INR {int(round(c.get('net_profit_inr', 0))):,}, "
                f"Risk: {c.get('risk_level', 'Low')} ({rs.get('profit_range_label', 'N/A')})"
            )
            if c.get("why_not_recommended"):
                lines.append(f"   Caution / Weak Factors: {c['why_not_recommended']}")

        lines.extend([
            "",
            f"FERTILIZER PLAN (50kg Commercial Bags · Total Est. Cost INR {int(fert_comm.get('total_cost_inr', 0)):,}):",
            f"- DAP (18-46-0): {fert_comm.get('dap_bags', 0)} bags (Basal)",
            f"- Urea (46-0-0): {fert_comm.get('urea_bags', 0)} bags -> Split: Basal {split_d.get('basal', {}).get('urea_bags', 0)} + Veg {split_d.get('vegetative', {}).get('urea_bags', 0)} + Flower {split_d.get('flowering', {}).get('urea_bags', 0)}",
            f"- MOP (0-0-60): {fert_comm.get('mop_bags', 0)} bags -> Basal {split_d.get('basal', {}).get('mop_bags', 0)} + Flower {split_d.get('flowering', {}).get('mop_bags', 0)}",
            "",
            "DATA SOURCES & LIMITATIONS:",
            "Sources: Open-Meteo Weather, ISRIC SoilGrids 2.0, Agmarknet/prices.csv, ICAR 50kg bag standards, Kaggle Crop_recommendation.csv RF.",
            "Limitations: Parametric yield/risk scenarios estimate uncertainty under average management; verify Soil Health Card with local KVK."
        ])

        paragraphs_xml = "".join(
            f'<w:p><w:r><w:t xml:space="preserve">{xml_escape(ln)}</w:t></w:r></w:p>'
            for ln in lines
        )
        document_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
            f'<w:body>{paragraphs_xml}<w:sectPr/></w:body></w:document>'
        )
        content_types = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
            '</Types>'
        )
        rels_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
            '</Relationships>'
        )

        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("[Content_Types].xml", content_types)
            zf.writestr("_rels/.rels", rels_xml)
            zf.writestr("word/document.xml", document_xml)

        return Response(
            content=buf.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": "attachment; filename=Farmer_Decision_Report.docx"},
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DOCX export failed: {str(e)}")
