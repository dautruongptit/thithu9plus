const r = String.raw;
const M = { H: 1, C: 12, N: 14, O: 16, Na: 23, Cu: 64, Ag: 108 };
const mass = (f) => [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((s, [, e, n]) => s + M[e] * (Number(n) || 1), 0);

export default [
  {
    slug: "hoa-hoc-kien-thuc-trong-tam",
    subject: "Hóa học",
    title: "Kiến thức trọng tâm Hóa học 12",
    intro: "Tóm tắt phần hữu cơ, điện hóa và kim loại của Hóa học 12 chương trình 2018, kèm công thức tính nhanh.",
    sections: [
      ["1. Công thức tính cơ bản", r`
<ul>
<li>$n = \frac{m}{M}$; &nbsp; $n = \frac{V}{24,79}$ (khí ở 25 °C, 1 bar, $V$ tính bằng lít); &nbsp; $C_M = \frac{n}{V}$; &nbsp; $C\% = \frac{m_{ct}}{m_{dd}} \cdot 100\%$.</li>
<li>Hiệu suất: $H = \frac{m_{\text{thực tế}}}{m_{\text{lí thuyết}}} \cdot 100\%$ (tính theo sản phẩm).</li>
<li>Điện phân (định luật Faraday): $n_e = \frac{It}{F}$ với $F \approx 96500$ C/mol; &nbsp; $m = \frac{AIt}{nF}$, trong đó $n$ là số electron mỗi ion trao đổi.</li>
</ul>`],
      ["2. Ester, lipid, carbohydrate", r`
<ul>
<li>Ester no, đơn chức, mạch hở: $\mathrm{C}_n\mathrm{H}_{2n}\mathrm{O}_2$ ($n \ge 2$). Thủy phân trong acid là phản ứng thuận nghịch; trong kiềm (xà phòng hóa) là phản ứng một chiều.</li>
<li>Chất béo là triester của glycerol với acid béo. Chất béo chứa nhiều gốc acid béo no thường ở thể rắn; chứa nhiều gốc không no thường ở thể lỏng.</li>
</ul>
<table><tr><th>Chất</th><th>Loại</th><th>Tráng bạc</th><th>Thủy phân tạo ra</th></tr>
<tr><td>Glucose {{C6H12O6}}</td><td>Monosaccharide</td><td>Có</td><td>Không thủy phân</td></tr>
<tr><td>Fructose {{C6H12O6}}</td><td>Monosaccharide</td><td>Có (chuyển hóa thành glucose trong kiềm)</td><td>Không thủy phân</td></tr>
<tr><td>Saccharose {{C12H22O11}}</td><td>Disaccharide</td><td>Không</td><td>Glucose và fructose</td></tr>
<tr><td>Maltose {{C12H22O11}}</td><td>Disaccharide</td><td>Có</td><td>Glucose</td></tr>
<tr><td>Tinh bột $(\mathrm{C}_6\mathrm{H}_{10}\mathrm{O}_5)_n$</td><td>Polysaccharide (đơn vị α-glucose)</td><td>Không</td><td>Glucose; tạo màu xanh tím với iodine</td></tr>
<tr><td>Cellulose $(\mathrm{C}_6\mathrm{H}_{10}\mathrm{O}_5)_n$</td><td>Polysaccharide (đơn vị β-glucose)</td><td>Không</td><td>Glucose</td></tr></table>`],
      ["3. Hợp chất chứa nitrogen và polymer", r`
<ul>
<li>Methylamine, ethylamine làm quỳ tím ẩm hóa xanh; aniline có tính base rất yếu, không làm đổi màu quỳ tím và tạo kết tủa trắng với nước bromine.</li>
<li>Amino acid có tính lưỡng tính. Số nhóm {{-NH2}} so với {{-COOH}} quyết định màu quỳ tím: glycine và alanine không đổi màu, lysine hóa xanh, glutamic acid hóa đỏ.</li>
<li>Phản ứng màu biuret: peptide có từ hai liên kết peptide trở lên và protein tạo màu tím với {{Cu(OH)2}} trong môi trường kiềm.</li>
</ul>
<table><tr><th>Cách tổng hợp</th><th>Điều kiện của monomer</th><th>Ví dụ</th></tr>
<tr><td>Trùng hợp</td><td>Có liên kết bội hoặc vòng kém bền</td><td>PE, PP, PVC, PS, cao su buna, capron (từ caprolactam)</td></tr>
<tr><td>Trùng ngưng</td><td>Có ít nhất hai nhóm chức phản ứng được với nhau</td><td>Nylon-6,6; poly(ethylene terephthalate); phenol formaldehyde</td></tr></table>`],
      ["4. Pin điện và điện phân", r`
<p>Dãy thế điện cực chuẩn (tính oxi hóa của ion tăng dần từ trái sang phải):</p>
<p>{{K^+}}, {{Ca^2+}}, {{Na^+}}, {{Mg^2+}}, {{Al^3+}}, {{Zn^2+}}, {{Fe^2+}}, {{Ni^2+}}, {{Sn^2+}}, {{Pb^2+}}, {{H^+}}, {{Cu^2+}}, {{Fe^3+}} (về {{Fe^2+}}), {{Ag^+}}, {{Au^3+}}</p>
<table><tr><th></th><th>Pin Galvani</th><th>Bình điện phân</th></tr>
<tr><td>Anode (xảy ra sự oxi hóa)</td><td>Cực âm, kim loại có $E^\circ$ nhỏ hơn</td><td>Cực dương</td></tr>
<tr><td>Cathode (xảy ra sự khử)</td><td>Cực dương, kim loại có $E^\circ$ lớn hơn</td><td>Cực âm</td></tr>
<tr><td>Năng lượng</td><td>Hóa năng thành điện năng</td><td>Điện năng thành hóa năng</td></tr></table>
<p>Sức điện động chuẩn của pin: $E^\circ_{pin} = E^\circ_{cathode} - E^\circ_{anode}$, luôn dương khi pin hoạt động.</p>`],
      ["5. Kim loại", r`
<ul>
<li>Tách kim loại: Na, K, Ca, Mg, Al bằng điện phân nóng chảy; kim loại hoạt động trung bình và yếu bằng nhiệt luyện, thủy luyện hoặc điện phân dung dịch.</li>
<li>Ăn mòn điện hóa cần đủ ba điều kiện: hai điện cực khác bản chất, tiếp xúc với nhau trực tiếp hoặc qua dây dẫn, cùng tiếp xúc với dung dịch chất điện li.</li>
<li>Màu ngọn lửa: Li đỏ tía, Na vàng, K tím nhạt, Ca đỏ cam, Sr đỏ son, Ba lục.</li>
<li>Nước cứng chứa nhiều {{Ca^2+}}, {{Mg^2+}}. Tính cứng tạm thời do muối hydrogencarbonate gây ra, mất đi khi đun sôi; tính cứng vĩnh cửu do muối chloride và sulfate gây ra. {{Na2CO3}} hoặc {{Na3PO4}} làm mềm được cả hai loại.</li>
<li>Phức chất gồm nguyên tử trung tâm và phối tử, ví dụ {{[Cu(NH3)4]^2+}} có nguyên tử trung tâm là {{Cu^2+}} và bốn phối tử {{NH3}}.</li>
</ul>`],
    ],
  },
  {
    slug: "hoa-hoc-bai-tap-tu-luyen",
    subject: "Hóa học",
    title: "Bài tập tự luyện Hóa học 12 (có đáp án)",
    intro: "Đề ngắn theo ba dạng câu hỏi của kỳ thi tốt nghiệp THPT. Nguyên tử khối: H = 1; C = 12; N = 14; O = 16; Na = 23; Cu = 64; Ag = 108.",
    parts: [
      {
        title: "Phần I. Trắc nghiệm nhiều lựa chọn", hint: "Mỗi câu chọn một phương án đúng.",
        items: [
          { q: r`Tên gọi của {{CH3COOC2H5}} là`, o: ["methyl acetate", "ethyl acetate", "ethyl formate", "methyl propionate"], a: 1, s: r`Gốc {{C2H5}} (ethyl) kết hợp với gốc acetate {{CH3COO}}.` },
          { q: r`Carbohydrate nào sau đây <b>không</b> bị thủy phân?`, o: ["Saccharose", "Tinh bột", "Cellulose", "Glucose"], a: 3, s: r`Glucose là monosaccharide.` },
          { q: r`Dung dịch chất nào sau đây làm quỳ tím chuyển sang màu xanh?`, o: ["Glycine", "Methylamine", "Aniline", "Acetic acid"], a: 1, s: r`Methylamine có tính base đủ mạnh; aniline là base rất yếu, glycine gần trung tính, acetic acid làm quỳ hóa đỏ.` },
          { q: r`Polymer nào sau đây được tổng hợp bằng phản ứng trùng ngưng?`, o: ["Polyethylene", "Poly(vinyl chloride)", "Nylon-6,6", "Polystyrene"], a: 2, s: r`Nylon-6,6 tạo từ hexamethylenediamine và adipic acid, đồng thời tách ra nước.` },
          { q: r`Biết $E^\circ_{\mathrm{Zn^{2+}/Zn}} = -0,76$ V và $E^\circ_{\mathrm{Cu^{2+}/Cu}} = 0,34$ V. Sức điện động chuẩn của pin Zn–Cu là`, o: ["0,42 V", "0,76 V", "1,10 V", "−1,10 V"], a: 2, s: r`$E^\circ_{pin} = 0,34 - (-0,76) = 1,10$ V.`, check: () => 0.34 + 0.76 },
          { q: r`Kim loại nào sau đây phản ứng mạnh với nước ở nhiệt độ thường?`, o: ["Fe", "Cu", "Na", "Ag"], a: 2, s: r`{{2Na + 2H2O → 2NaOH + H2}}.` },
          { q: r`Nước cứng là nước chứa nhiều ion nào?`, o: ["{{Na^+}}, {{K^+}}", "{{Ca^2+}}, {{Mg^2+}}", "{{Cu^2+}}, {{Fe^2+}}", "{{Cl^-}}, {{SO4^2-}}"], a: 1, s: r`Độ cứng của nước do {{Ca^2+}} và {{Mg^2+}} gây ra.` },
          { q: r`Xà phòng hóa hoàn toàn 8,8 g ethyl acetate bằng dung dịch NaOH dư. Khối lượng muối thu được là`, o: ["4,1 g", "6,8 g", "8,2 g", "9,6 g"], a: 2, s: r`$n = \frac{8,8}{88} = 0,1$ mol, muối là {{CH3COONa}} nên $m = 0,1 \cdot 82 = 8,2$ g.`, check: () => (8.8 / mass("C4H8O2")) * mass("C2H3O2Na") },
        ],
      },
      {
        title: "Phần II. Trắc nghiệm đúng sai", hint: "Trong mỗi ý a), b), c), d), chọn Đúng hoặc Sai.",
        items: [
          { q: r`Xét glucose và cellulose.`, tf: [
            [r`Glucose có phản ứng tráng bạc.`, true, r`Trong dung dịch, glucose có dạng mạch hở chứa nhóm –CHO.`],
            [r`Cellulose gồm các đơn vị β-glucose nối với nhau bằng liên kết β-1,4-glycoside.`, true, r`Đây là cấu tạo mạch không phân nhánh của cellulose.`],
            [r`Thủy phân hoàn toàn cellulose thu được fructose.`, false, r`Sản phẩm là glucose.`],
            [r`Lên men hoàn toàn 18 g glucose (hiệu suất 100%) thu được 4,6 g ethanol.`, false, r`{{C6H12O6 → 2C2H5OH + 2CO2}}. $n_{glucose} = 0,1$ mol, tạo 0,2 mol ethanol, tức 9,2 g.`, () => Math.abs((18 / mass("C6H12O6")) * 2 * mass("C2H6O") - 4.6) < 1e-9],
          ] },
          { q: r`Điện phân dung dịch {{CuSO4}} dư với điện cực trơ, cường độ dòng điện 2 A trong 965 giây. Cho $F = 96500$ C/mol, hiệu suất điện phân 100%.`, tf: [
            [r`Ở cathode, ion {{Cu^2+}} bị khử thành Cu.`, true, r`{{Cu^2+}} + 2e → Cu.`],
            [r`Ở anode có khí {{O2}} thoát ra.`, true, r`{{2H2O → O2}} + {{4H^+}} + 4e.`],
            [r`Khối lượng Cu bám vào cathode là 0,64 g.`, true, r`$n_e = \frac{2 \cdot 965}{96500} = 0,02$ mol nên $n_{Cu} = 0,01$ mol, $m = 0,64$ g.`, () => Math.abs((64 * 2 * 965) / (2 * 96500) - 0.64) < 1e-9],
            [r`pH của dung dịch tăng dần trong quá trình điện phân.`, false, r`Ở anode sinh ra {{H^+}} nên pH giảm.`],
          ] },
        ],
      },
      {
        title: "Phần III. Trắc nghiệm trả lời ngắn", hint: "Ghi kết quả bằng số, tối đa 4 ký tự.",
        items: [
          { q: r`Cho 7,5 g glycine tác dụng hoàn toàn với dung dịch NaOH vừa đủ. Khối lượng muối thu được là bao nhiêu gam?`, sa: "9,7", s: r`$n = \frac{7,5}{75} = 0,1$ mol; muối {{H2NCH2COONa}} có $M = 97$ nên $m = 9,7$ g.`, check: () => (7.5 / mass("C2H5NO2")) * mass("C2H4NO2Na") },
          { q: r`Có bao nhiêu tripeptide mạch hở mà phân tử chứa đồng thời một gốc Gly, một gốc Ala và một gốc Val?`, sa: "6", s: r`Số cách sắp xếp ba gốc khác nhau: $3! = 6$.`, check: () => 3 * 2 * 1 },
          { q: r`Một loại polyethylene có phân tử khối trung bình 56 000. Hệ số polymer hóa trung bình là bao nhiêu?`, sa: "2000", s: r`Mắt xích {{-CH2-CH2-}} có $M = 28$; $\frac{56000}{28} = 2000$.`, check: () => 56000 / mass("C2H4") },
          { q: r`Cho 9 g glucose tác dụng hoàn toàn với lượng dư thuốc thử Tollens. Khối lượng Ag thu được là bao nhiêu gam?`, sa: "10,8", s: r`$n_{glucose} = \frac{9}{180} = 0,05$ mol, tạo 0,1 mol Ag; $m = 0,1 \cdot 108 = 10,8$ g.`, check: () => (9 / mass("C6H12O6")) * 2 * M.Ag },
        ],
      },
    ],
  },
];
