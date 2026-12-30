/* ==========================================================================
   A&R LapScope A–Z v4.3 — Laptop & PC Health Check — A to Z — shared logic (used by report.html and compare.html)
   v4.3: CPU stress test stopped by heat (st.hot), "new or used" seller claim, Windows 10 end-of-support note.
   v4.2: automatic-update notice (AR.updateInit), SSD generation, Windows drive = main drive,
         corrected drive errors are information only, free SSD speed check.
   v4.1: share (WhatsApp text, app link, offline QR code), RAM quick test + Windows Memory
         Diagnostic result, SSD usage history + SSD stress test.
   v4.0: Pro licence — everything free until 10 Sep 2027, then Pro features need a code
         (battery details, year made, 10-min stress test, comparison, print/PDF).
   v3.3: temperature — CPU thermal zone preferred, stuck sensor detected (scan + live readings during the stress test)
   Developed by A&R Solution BD — anwar.kus@gmail.com — arsolutionbd.com

   Contents: language helpers, generic CPU parser (any generation), seller-claim
   matcher, warning-sign engine, scoring model (0–100), identity / model
   numbers, warranty links, test-result scoring, laptop name/note, key specs.

   v3.2: manufacture year from HP serial / model generation / processor (display panel
   only a hint), old/replaced display note, battery Wh, temperature normal range + why
   coloured, stress-test limits per duration and processor class, model + storage card.

   Lock rule (v3.1): RED only for locks that survive a fresh Windows install —
   BIOS password and Autopilot. MDM, office domain, Azure AD, work account,
   BitLocker and unofficial Windows are BLUE info (no score penalty).

   SDLC: Research → Plan → Design → Risk analysis → Code → Test → Deliver
   (full notes in README.txt and app/checker.ps1 header).
   ========================================================================== */
/* ---- vendored: qrcode-generator 2.0.4 (MIT, (c) 2009 Kazuhiko Arase) — QR codes drawn offline (v4.1 share) ---- */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
/* ---- end vendored ---- */

(function (G) {
'use strict';
const AR = {};
let BN = false;

/* ---------------- language ---------------- */
AR.initLang = function () {
  let lang = 'en';
  try {
    const h = (location.hash || '').replace('#', '');
    const s = localStorage.getItem('arlc_lang');
    lang = (h === 'bn' || h === 'en') ? h : (s === 'bn' ? 'bn' : 'en');
  } catch (e) {}
  BN = lang === 'bn'; AR.BN = BN; AR.LANG = lang;
  return lang;
};
AR.setLang = function (lang) {
  try { localStorage.setItem('arlc_lang', lang); } catch (e) {}
  location.hash = lang; location.reload();
};
AR.applyStatic = function () {
  if (!BN) return;
  document.documentElement.lang = 'bn'; document.body.classList.add('bn');
  document.querySelectorAll('[data-bn]').forEach(el => { el.innerHTML = el.dataset.bn; });
  document.querySelectorAll('[data-bn-ph]').forEach(el => { el.placeholder = el.dataset.bnPh; });
  document.querySelectorAll('[data-bn-title]').forEach(el => { el.title = el.dataset.bnTitle; });
};
const L = AR.L = (en, bn) => BN ? bn : en;
const bnD = AR.bnD = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const num = AR.num = n => String(BN ? bnD(n) : String(n)).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));   // escaped: WMI number fields may hold text
AR.toAscii = s => String(s == null ? '' : s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
// Windows PowerShell 5.1 saves an empty list as {}: treat it as empty.
const arr = AR.arr = v => Array.isArray(v) ? v.filter(x => x != null) : (v == null || v === '' || (typeof v === 'object' && !Object.keys(v).length) ? [] : [v]);
const esc = AR.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ORD_BN = {1:'১ম',2:'২য়',3:'৩য়',4:'৪র্থ',5:'৫ম',6:'৬ষ্ঠ',7:'৭ম',8:'৮ম',9:'৯ম',10:'১০ম'};
const ordEn = n => n + ((n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({1:'st',2:'nd',3:'rd'}[n % 10] || 'th'));
const genText = n => L(ordEn(n) + ' gen', (ORD_BN[n] || bnD(n) + 'তম') + ' জেনারেশন');
const seriesText = n => L('Series ' + n, 'সিরিজ ' + bnD(n));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
AR.NOW_YEAR = new Date().getFullYear();
AR.money = n => num(Math.round(+n).toLocaleString('en-IN'));
AR.tk = n => L(AR.money(n) + ' Tk', AR.money(n) + ' ৳');   // the ৳ sign is a Bengali letter, so English mode writes "Tk"

/* =====================================================================
   Generic CPU parser — any vendor / generation
   ===================================================================== */
const INTEL_YEAR = {1:2010,2:2011,3:2012,4:2013,5:2015,6:2015,7:2016,8:2017,9:2019,10:2019,11:2020,12:2022,13:2023,14:2024};
const AMD_YEAR   = {1:2017,2:2018,3:2019,4:2020,5:2021,6:2022,7:2023,8:2024,9:2024};
AR.parseCPU = function (raw) {
  const n = String(raw || '').replace(/\((R|TM|C)\)|®|™/gi, ' ').replace(/\s+/g, ' ').trim();
  const r = {raw:n, vendor:/intel/i.test(n) ? 'Intel' : /amd/i.test(n) ? 'AMD' : /qualcomm|snapdragon/i.test(n) ? 'Qualcomm' : '',
             line:'', tier:'', gen:null, genLabel:'', model:'', suffix:'', year:null, win11:null, lowEnd:false, note:'', rebrand:false};
  let m;
  if ((m = n.match(/Core\s*Ultra\s*(X?\d+)\s+(\d)(\d{2})([A-Z][A-Z0-9]{0,2})?/i))) {
    const s = +m[2];
    Object.assign(r, {vendor:'Intel', line:'Core Ultra', tier:'Ultra ' + m[1].toUpperCase(), gen:s, genLabel:seriesText(s),
      model:m[2] + m[3] + (m[4] || '').toUpperCase(), suffix:(m[4] || '').toUpperCase(), year:({1:2023,2:2024,3:2026})[s] || null, win11:true});
  } else if ((m = n.match(/\bi([3579])[- ](\d{3,5})([A-Z][A-Z0-9]{0,2})?/i))) {
    const d = m[2]; let g;
    if (d.length === 3) g = 1;
    else if (d.length === 5) g = +d.slice(0, 2);
    else if (d[0] === '1' && +d[1] <= 4) g = +d.slice(0, 2);
    else g = +d[0];
    Object.assign(r, {vendor:'Intel', line:'Core i', tier:'i' + m[1], gen:g, genLabel:genText(g),
      model:'i' + m[1] + '-' + d + (m[3] || '').toUpperCase(), suffix:(m[3] || '').toUpperCase(), year:INTEL_YEAR[g] || null, win11:g >= 8});
  } else if ((m = n.match(/\bi([3579])\s+CPU\s+([A-Z]{0,2})\s*(\d{3})\b/i))) { // 1st gen: "i7 CPU Q 720"
    Object.assign(r, {vendor:'Intel', line:'Core i', tier:'i' + m[1], gen:1, genLabel:genText(1),
      model:'i' + m[1] + '-' + m[3] + (m[2] || '').toUpperCase(), suffix:((m[2] || '') === 'Q' ? 'QM' : (m[2] || '')).toUpperCase(), year:2010, win11:false});
  } else if ((m = n.match(/\bCore\s+([357])\s+(\d)(\d{2})([A-Z][A-Z0-9]{0,2})?/i))) {
    const s = +m[2];
    Object.assign(r, {vendor:'Intel', line:'Core', tier:'Core ' + m[1], gen:s, genLabel:seriesText(s),
      model:m[2] + m[3] + (m[4] || '').toUpperCase(), suffix:(m[4] || '').toUpperCase(), year:({1:2024,2:2025,3:2026})[s] || null, win11:true});
  } else if ((m = n.match(/\bm([357])[- ]?(\d)(Y\d{2}|\d{3}Y)/i)) || (m = n.match(/Core\s*M[- ]?(5)(Y\d{2})/i))) {
    const g = m.length > 3 ? +m[2] : 5;
    Object.assign(r, {vendor:'Intel', line:'Core m', tier:m.length > 3 ? 'm' + m[1] : 'Core M', gen:g, genLabel:genText(g),
      model:m[0], suffix:'Y', year:INTEL_YEAR[g] || null, win11:g >= 8, lowEnd:true});
  } else if ((m = n.match(/Ryzen\s+AI\s+Max\+?\s+(?:PRO\s+)?(\d{3})/i))) {
    Object.assign(r, {vendor:'AMD', line:'Ryzen AI', tier:'Ryzen AI Max', gen:+m[1][0], genLabel:L('AI ' + m[1][0] + '00 series', 'AI ' + bnD(m[1][0]) + '০০ সিরিজ'), model:m[1], year:2025, win11:true});
  } else if ((m = n.match(/Ryzen\s+AI\s+(?:PRO\s+)?(\d)\s+(?:PRO\s+)?(HX\s+)?(\d{3})/i))) {
    Object.assign(r, {vendor:'AMD', line:'Ryzen AI', tier:'Ryzen AI ' + m[1], gen:+m[3][0], genLabel:L('AI ' + m[3][0] + '00 series', 'AI ' + bnD(m[3][0]) + '০০ সিরিজ'),
      model:m[3], suffix:m[2] ? 'HX' : '', year:2024, win11:true});
  } else if ((m = n.match(/Ryzen\s+(\d)\s+(?:PRO\s+)?(\d)(\d)(\d{2})([A-Z][A-Z0-9]{0,3})?/i))) {
    const s = +m[2], arch = m[4][0];
    Object.assign(r, {vendor:'AMD', line:'Ryzen', tier:'Ryzen ' + m[1], gen:s, genLabel:L(s + '000 series', bnD(s) + '০০০ সিরিজ'),
      model:m[2] + m[3] + m[4] + (m[5] || '').toUpperCase(), suffix:(m[5] || '').toUpperCase(), year:AMD_YEAR[s] || null,
      win11: s >= 3 ? true : (s === 2 ? null : false)});
    if (s >= 7 && s <= 8 && arch === '3') { r.note = L('Older design (Zen 3, 2021) under a newer name', 'নতুন নামে পুরনো (Zen 3, ২০২১) ডিজাইন'); r.rebrand = true; }
    if (s >= 7 && s <= 8 && arch === '2') { r.note = L('Even older design (Zen 2) under a newer name', 'নতুন নামে আরও পুরনো (Zen 2) ডিজাইন'); r.rebrand = true; }
  } else if (/Core\s*2\s*(Duo|Quad|Solo|Extreme)/i.test(n)) {
    Object.assign(r, {vendor:'Intel', line:'Core 2', tier:'Core 2', genLabel:L('2006–2010 era', '২০০৬–২০১০ যুগের'), year:2008, win11:false, lowEnd:true});
  } else if (/Snapdragon|Qualcomm/i.test(n)) {
    Object.assign(r, {vendor:'Qualcomm', line:'Snapdragon', tier:'Snapdragon', genLabel:'ARM', win11:true, year:2024,
      note:L('ARM processor: some older software, games and printer drivers will not run', 'ARM প্রসেসর: কিছু পুরনো সফটওয়্যার, গেম আর প্রিন্টার ড্রাইভার চলে না')});
  } else if (/Xeon/i.test(n)) {
    Object.assign(r, {line:'Xeon', tier:'Xeon', genLabel:L('workstation', 'ওয়ার্কস্টেশন'), note:L('Mobile workstation processor', 'মোবাইল ওয়ার্কস্টেশন প্রসেসর')});
  } else if (/Celeron|Pentium|Atom|Athlon|Sempron|\bA\d{1,2}(?:-\d{4})?|\bE\d-\d{4}|\bN\d{2,3}\b/i.test(n)) {
    r.lowEnd = true;
    const fam = n.match(/Celeron|Pentium(?:\s+(?:Gold|Silver))?|Atom|Athlon(?:\s+(?:Gold|Silver))?|Sempron/i);
    r.line = r.tier = fam ? fam[0] : (r.vendor === 'AMD' ? 'AMD A-series' : 'Intel N');
    if (!fam && (m = n.match(/\bN(\d{2,3})\b/)) && r.vendor === 'Intel') { r.tier = 'N' + m[1]; r.win11 = true; r.year = +m[1] >= 150 && +m[1] < 300 ? 2025 : 2023; }
    m = n.match(/\b[A-Z]?\d{3,5}[A-Z]{0,2}\b/); r.model = m ? m[0] : '';
  }
  return r;
};

AR.segment = function (r) {
  const s = r.suffix || '';
  if (r.lowEnd && r.line !== 'Core m') return L('Entry-level: light work only (browsing, office)', 'এন্ট্রি-লেভেল: শুধু হালকা কাজের জন্য (ব্রাউজিং, অফিস)');
  if (r.line === 'Ryzen AI') return L('New AI laptop processor', 'নতুন AI ল্যাপটপ প্রসেসর') + (s === 'HX' ? L(' (high performance)', ' (হাই-পারফরম্যান্স)') : '');
  if (/^HX/.test(s)) return L('Top performance (gaming, workstation)', 'সর্বোচ্চ পারফরম্যান্স (গেমিং, ওয়ার্কস্টেশন)');
  if (/^(H|HK|HQ|HS|MQ|QM)/.test(s)) return L('High performance (heavy work, gaming)', 'হাই-পারফরম্যান্স (ভারী কাজ, গেমিং)');
  if (/^P/.test(s)) return L('Balanced performance (thin laptops)', 'মাঝারি পারফরম্যান্স (পাতলা ল্যাপটপ)');
  if (/^U/.test(s)) return L('Low power (office, study), longer battery life', 'কম বিদ্যুৎ খরচ (অফিস, পড়াশোনা), ব্যাটারি বেশি চলে');
  if (/^G\d/.test(s)) return L('Low power', 'কম বিদ্যুৎ খরচ') + (s === 'G7' ? L(', good integrated graphics', ', ভালো ইন্টিগ্রেটেড গ্রাফিক্স') : '');
  if (/^Y/.test(s)) return L('Very low power (thin laptops), slower', 'খুব কম বিদ্যুৎ (পাতলা ল্যাপটপ), স্পিড কম');
  if (/^V/.test(s)) return L('Very low power, efficient (Lunar Lake)', 'খুব কম বিদ্যুৎ, দক্ষ (Lunar Lake)');
  if (s === 'M') return L('Older mobile processor', 'পুরনো মোবাইল প্রসেসর');
  if ((r.line === 'Core i' || r.line === 'Ryzen') && /^(K|KF|KS|F|T|S|X|X3D|G|GE|)$/.test(s)) return L('Desktop processor (not normally found in laptops)', 'ডেস্কটপ প্রসেসর (ল্যাপটপে সাধারণত থাকে না)');
  return '';
};

/* =====================================================================
   Context: everything derived from one laptop's hardware data
   ===================================================================== */
const RAMTYPE = {20:'DDR',21:'DDR2',22:'DDR2',24:'DDR3',26:'DDR4',27:'LPDDR',28:'LPDDR2',29:'LPDDR3',30:'LPDDR4',34:'DDR5',35:'LPDDR5'};
AR.RAMTYPE = RAMTYPE;
AR.GENERIC_SERIAL = /^(|to be filled.*|default string|system serial number|none|n\/a|0+|123456789|0123456789|chassis serial number|not specified|oem|serial number)$/i;
AR.HW_FAULT_CODES = [10, 24, 43];

AR.ctx = function (hw) {
  const D = hw || {};
  const S = D.system || {}, CPU = D.cpu || {}, RAM = D.ram || {}, B = D.battery || {}, W = D.windows || {}, E = D.events || {};
  const SEC = D.security || {}, CORP = SEC.corp || {}, BP = SEC.biosPw || {};
  const CI = AR.parseCPU(CPU.name);
  const isLaptop = !!(S.pcSystemType === 2 || arr(S.chassis).some(c => [8,9,10,11,12,14,18,21,30,31,32].includes(+c)) || B.present);
  const internalDisks = arr(D.disks).filter(x => !/^(USB|SD|MMC_USB|File Backed Virtual)$/i.test(x.bus || ''));
  // v4.2: the drive that holds Windows; older saved files do not say which one, then the largest
  const mainDisk = internalDisks.find(x => x.sys === true) || internalDisks.slice().sort((a, b) => (+b.sizeGB || 0) - (+a.sizeGB || 0))[0] || null;
  const diskTotal = internalDisks.reduce((a, x) => a + (+x.sizeGB || 0), 0);
  const mainScreen = arr(D.monitors).filter(m => +m.inches > 0).sort((a, b) => a.inches - b.inches)[0] || null;
  const battery = arr(B.batteries)[0] || null;
  const battHealth = (battery && battery.design > 0 && battery.full > 0) ? Math.round(battery.full / battery.design * 100) : null;
  const mods = arr(RAM.modules);
  const ramType = mods.length ? (RAMTYPE[+mods[0].type] || RAMTYPE[+mods[0].oldType] || '') : '';
  const ramMHz = mods.reduce((a, m) => Math.max(a, +m.speed || 0), 0) || mods.reduce((a, m) => Math.max(a, +m.maxSpeed || 0), 0) || null;
  const ramGB = +RAM.totalGB || +RAM.usableGB || 0;
  const gpus = arr(D.gpu);
  const dedicatedGpu = gpus.filter(g => /nvidia|geforce|quadro|rtx|gtx|radeon\s*(rx|pro|r[579]|\d{3,4}m)|arc\s*a\d/i.test(g.name || ''));
  // Windows' own enrollment entries ("Cloud/Deploy/Local Authority") are not a company (also cleans v3.0 data)
  const mdm = arr(CORP.mdm).filter(x => !/Authority$/i.test(String(x).split(' / ')[0].trim()));
  const corpLock = !!CORP.autopilotTenant;                 // Autopilot survives a reinstall → real lock
  const biosLocked = !!(BP.checked && BP.set);
  const companyTrace = !!(mdm.length || CORP.azureJoined || CORP.domainJoined || CORP.workplaceJoined); // removable
  const winUnofficial = W.unofficial === true || (W.unofficial === undefined && /GVLK/i.test(W.channel || '') && !CORP.domainJoined);
  return {D, S, CPU, RAM, B, W, E, SEC, CORP, BP, CI, isLaptop, internalDisks, mainDisk, diskTotal, mainScreen, battery, battHealth,
          mods, ramType, ramMHz, ramGB, gpus, dedicatedGpu, mdm, corpLock, biosLocked, companyTrace, winUnofficial,
          biosOpen: !!(BP.checked && !BP.set), locked: corpLock || biosLocked};
};

/* ---------------- user's own name / note for a laptop (e.g. "Mirpur – Rahim Telecom") ---------------- */
AR.labelOf = st => String((st || {}).label || '').trim().slice(0, 60);
AR.noteOf = st => String((st || {}).note || '').trim().slice(0, 300);
AR.displayName = (c, st) => AR.labelOf(st) || AR.friendlyName(c);

/* =====================================================================
   v3.2 — When was this laptop made?  (never from the display panel alone:
   panels can be old stock or replaced — a 2022 laptop showed a 2019 panel)
   1. HP serial: 4th char = year digit, 5th–6th = week (5CG31534G4 → 2023 wk 15)
   2. Model generation: EliteBook/ProBook/ZBook Gn → 2013+n, ThinkPad "Gen n",
      ThinkPad T480-style, Dell Latitude 5420-style (3rd digit = year)
   3. Processor release year = the earliest possible year (hard floor)
   4. Display panel year = only a hint
   ===================================================================== */
AR.modelYear = function (c) {
  const S = c.S || {}, txt = [S.productVersion, S.model, S.family, S.productName].map(x => String(x || '')).join(' | ');
  const brand = AR.brandOf(c);
  let m;
  if (brand === 'HP') {
    if ((m = txt.match(/\b(?:EliteBook|ProBook|ZBook)\s+(?:\d|X)\s+(?:Flip\s+)?G1[ai]\b/i))) return 2025;   // 2025 naming
    if ((m = txt.match(/\b(?:EliteBook|ProBook|ZBook|Elite\s*Dragonfly|EliteDesk|ProDesk)\b[^|]*?\bG(\d{1,2})\b/i))) { const n = +m[1]; if (n >= 1 && n <= 13) return 2013 + n; }
  }
  if (brand === 'Lenovo' || /thinkpad/i.test(txt)) {
    if ((m = txt.match(/X1\s+Carbon[^|]*?Gen\s*(\d{1,2})/i))) return 2012 + +m[1];
    if ((m = txt.match(/X1\s+Yoga[^|]*?Gen\s*(\d{1,2})/i))) return 2015 + +m[1];
    if ((m = txt.match(/\b(?:P1|X1\s+Extreme)\b[^|]*?Gen\s*(\d{1,2})/i))) return 2017 + +m[1];          // P1 Gen 1 / X1 Extreme Gen 1 = 2018
    if ((m = txt.match(/\b(?:P16s?|P16v|T16|Z13|Z16)\b[^|]*?Gen\s*(\d{1,2})/i))) return 2021 + +m[1];      // P16 / T16 / Z13 Gen 1 = 2022
    if ((m = txt.match(/ThinkPad[^|]*?Gen\s*(\d{1,2})/i))) { const n = +m[1]; if (n >= 1 && n <= 8) return 2019 + n; }
    if ((m = txt.match(/ThinkPad\s+[TELXP](\d)([4-9])[05]s?\b/i))) return 2010 + +m[2];                       // T480 → 2018, X390 → 2019
  }
  if (brand === 'Dell' && (m = txt.match(/\bLatitude\s+(E)?([3579])(\d)(\d)(\d)\b/i))) {
    // E7450 → 2015 (old E series); 7490 → 2018; 5420 → 2021. Latitude 3450 / 7450 exist in 2015 AND 2024 → pick the one nearest the processor year
    const d = +m[4], old = 2009 + d, nw = 2019 + d;
    if (m[1] || d >= 7) return old;
    const cpu = c.CI && c.CI.year;
    return cpu && Math.abs(old - cpu) < Math.abs(nw - cpu) ? old : nw;
  }
  return null;
};
AR.serialDate = function (c) {
  if (AR.brandOf(c) !== 'HP') return null;                 // only HP encodes the build date in the serial
  const s = String((c.S || {}).serial || '').trim().toUpperCase();
  const m = s.match(/^[0-9A-Z]{3}(\d)(\d\d)[0-9A-Z]{4}$/); if (!m) return null;
  const d = +m[1], week = +m[2]; if (week < 1 || week > 53) return null;
  const floor = (c.CI.year || 2008) - 1, ref = Math.max(c.CI.year || 0, AR.modelYear(c) || 0) || AR.NOW_YEAR - 3;
  const cands = [2000, 2010, 2020, 2030].map(b => b + d).filter(y => y >= floor && y <= AR.NOW_YEAR);
  if (!cands.length) return null;
  const year = cands.sort((a, b) => Math.abs(a - ref) - Math.abs(b - ref))[0];
  return {year, week, month:Math.min(12, Math.max(1, Math.ceil(week / 4.35)))};
};
AR.MONTHS = () => L('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', 'জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর').split(' ');
AR.madeYear = function (c) {
  const panel = c.mainScreen && +c.mainScreen.year > 1995 ? +c.mainScreen.year : null;
  const cpu = c.CI.year || null, gen = AR.modelYear(c), ser = AR.serialDate(c);
  let year = null, src = '';
  if (ser) { year = ser.year; src = 'serial'; }
  else if (gen && (!cpu || (gen >= cpu - 1 && gen <= cpu + 3))) { year = cpu ? Math.max(gen, cpu) : gen; src = 'model'; }   // a model year far from the processor year is a mis-parse
  else if (cpu) { year = cpu; src = 'cpu'; }
  else if (panel) { year = panel; src = 'panel'; }
  const panelOld = !!(panel && year && src !== 'panel' && panel <= year - 2);
  const srcTxt = {serial:L('from serial', 'সিরিয়াল থেকে'), model:L('from model generation', 'মডেলের জেনারেশন থেকে'),
                  cpu:L('from processor year', 'প্রসেসরের সাল থেকে'), panel:L('from display year', 'ডিসপ্লের সাল থেকে')}[src] || '';
  return {year, src, srcTxt, serial:ser, gen, cpu, panel, panelOld};
};

/* ---------------- battery size in Wh (Windows reports mWh) ---------------- */
AR.batteryWh = function (c) {
  const bt = c.battery; if (!bt || !(+bt.design > 0)) return null;
  const r = v => Math.round(+v / 1000);
  return {design:r(bt.design), full:+bt.full > 0 ? r(bt.full) : null};
};

/* ---------------- temperature: show the normal range and why it is coloured ---------------- */
AR.TEMP_NORMAL = () => L('Normal: 35–55°C idle · 50–70°C light use · 75–95°C under load', 'স্বাভাবিক: কিছু না চললে ৩৫–৫৫°C · হালকা কাজে ৫০–৭০°C · ভারী কাজে ৭৫–৯৫°C');
/* v3.3: which reading to trust. Windows gives "ACPI thermal zones": several board sensors (CPU, charger, chipset…),
   and some firmware (often HP) returns a fixed value. Prefer the zone named CPU; else the highest. */
AR.zoneTemp = function (zones, key) {
  const zs = arr(zones).filter(z => z && +z[key] > 0 && +z[key] < 120); if (!zs.length) return null;
  const cpu = zs.filter(z => /cpu/i.test(z.n || '')), pool = cpu.length ? cpu : zs;
  const z = pool.reduce((a, b) => (+b[key] > +a[key] ? b : a));
  return {t:+z[key], zone:String(z.n || ''), isCpu:cpu.length > 0};
};
AR.thermalPick = function (c) {
  const zs = arr(c.D.thermalZones);
  if (zs.length) {
    const p = AR.zoneTemp(zs, 't2'); if (!p) return null;
    const gap = +c.D.thermalGapSec || 0;
    p.same = gap >= 5 && zs.every(z => z.t1 != null && +z.t1 === +z.t2);   // nothing changed at all during the scan
    p.gap = gap; return p;
  }
  const ts = arr(c.D.thermal).map(Number).filter(t => t > 0 && t < 120); if (!ts.length) return null;   // scans before v3.3
  return {t:Math.max(...ts), zone:'', isCpu:false, same:false, gap:0};
};
// st = saved stress result; v3.3 keeps live readings taken during the test in st.temp {min, max, n}
AR.thermalCheck = function (c, st) {
  const p = AR.thermalPick(c); if (!p) return null;
  const t = p.t, tl = st && st.temp && +st.temp.n >= 3 ? st.temp : null;
  const stuck = !!(tl && +tl.max - +tl.min < 1);
  let cls = t > 80 ? 'bad' : t > 60 ? 'warn' : 'ok', why = '';
  const src = p.zone ? L(`Sensor: ${esc(p.zone)}${p.isCpu ? ' (processor zone)' : ' (board sensor, not the processor core)'}.`, `সেন্সর: ${esc(p.zone)}${p.isCpu ? ' (প্রসেসরের জোন)' : ' (বোর্ডের সেন্সর, প্রসেসরের ভেতরের নয়)'}।`) : '';
  if (stuck) {
    cls = 'na';
    why = L(`Sensor not reliable: it stayed at ${num(tl.min)}°C for the whole stress test while the processor was working hard. This is a fixed value from the firmware, not the real temperature — ignore it.`,
      `সেন্সর ভরসাযোগ্য নয়: প্রসেসর পুরো জোরে চলার সময়ও পুরো স্ট্রেস টেস্টে ${num(tl.min)}°C-এ আটকে ছিল। এটা ফার্মওয়্যারের একটা স্থির মান, আসল তাপমাত্রা নয় — উপেক্ষা করুন।`);
  } else if (tl) {
    cls = +tl.max > 97 ? 'bad' : +tl.max > 92 ? 'warn' : 'ok';
    why = L(`During the stress test: ${num(tl.min)} → ${num(tl.max)}°C (normal under full load: up to 95°C). `, `স্ট্রেস টেস্টের সময়: ${num(tl.min)} → ${num(tl.max)}°C (পুরো লোডে স্বাভাবিক: ৯৫°C পর্যন্ত)। `)
      + (cls === 'ok' ? L('The sensor works and cooling is fine.', 'সেন্সর কাজ করছে, কুলিং ঠিক আছে।') : L('Too hot under load: the fan, dust or thermal paste need service.', 'লোডে বেশি গরম: ফ্যান, ধুলা বা থার্মাল পেস্টের সার্ভিস দরকার।'));
  } else if (p.same && cls !== 'ok') {
    cls = 'warn';
    why = L(`Why orange: ${num(t)}°C is high for a laptop that is not busy, but the reading did not change at all during the ${num(p.gap)}-second scan — the sensor may be stuck. Run the CPU stress test: the tool watches the temperature live and tells you if it is real.`,
      `কমলা কেন: কিছু না চলা অবস্থায় ${num(t)}°C বেশি, কিন্তু ${num(p.gap)} সেকেন্ডের স্ক্যানে মান একটুও বদলায়নি — সেন্সর আটকে থাকতে পারে। প্রসেসর স্ট্রেস টেস্ট চালান: টুল তখন তাপমাত্রা সরাসরি দেখে বলে দেবে আসল কিনা।`);
  } else if (cls !== 'ok') {
    why = L(`Why ${cls === 'bad' ? 'red' : 'orange'}: ${num(t)}°C is above normal for a laptop that is not busy (normal 35–55°C). Many laptops (often HP) report a wrong value here. Run the CPU stress test: the tool watches the temperature live and tells you if it is real.`,
      `${cls === 'bad' ? 'লাল' : 'কমলা'} কেন: কিছু না চলা অবস্থায় ${num(t)}°C স্বাভাবিকের চেয়ে বেশি (স্বাভাবিক ৩৫–৫৫°C)। অনেক ল্যাপটপ (বিশেষ করে HP) এখানে ভুল মান দেখায়। প্রসেসর স্ট্রেস টেস্ট চালান: টুল তখন তাপমাত্রা সরাসরি দেখে বলে দেবে আসল কিনা।`);
  }
  return {t, cls, normal:AR.TEMP_NORMAL(), why, src, stuck, live:tl, same:p.same, zone:p.zone, isCpu:p.isCpu};
};


/* ---------------- CPU stress test: what speed drop is normal for 1 / 3 / 10 minutes ---------------- */
AR.stressLimits = function (durSec, c) {
  const perf = !!(c && c.CI && /^H|^K|^F$|^X$/i.test(c.CI.suffix || ''));   // H/HS/HX/HK laptops (and desktops) should hold speed better
  const set = durSec <= 90 ? (perf ? [8, 20] : [10, 25]) : durSec <= 300 ? (perf ? [12, 30] : [15, 35]) : (perf ? [15, 35] : [20, 40]);
  return {ok:set[0], warn:set[1], perf};
};
/* v4.3: when the test stops by itself. Many Intel laptop processors are built for up to 100–105°C and touch it for a few
   seconds in turbo, so 100°C counts only after 30 s; 105°C always. Two readings in a row (5 s apart), and never from a
   sensor that has not moved since before the test. temps = [{t:°C, s:second}], the first one taken before the load. */
AR.STRESS_STOP = {hot:100, max:105, after:30};
AR.stressTooHot = function (temps) {
  const H = AR.STRESS_STOP, v = temps.map(x => x.t);
  if (v.length < 3 || Math.max(...v) - Math.min(...v) < 1) return false;
  const last = temps.slice(-2);
  return last.every(x => x.s > 0 && x.t >= H.max) || last.every(x => x.s >= H.after && x.t >= H.hot);
};
// hot = °C at which the test stopped itself: one step worse than the speed drop alone
AR.stressVerdict = function (drop, durSec, c, hot) {
  const lim = AR.stressLimits(durSec, c), d = Math.max(0, Math.round(+drop || 0));
  let cls = d <= lim.ok ? 'ok' : d <= lim.warn ? 'warn' : 'bad';
  if (hot) cls = cls === 'ok' ? 'warn' : 'bad';
  const mins = Math.max(1, Math.round(durSec / 60));
  const label = {ok:L('✅ Normal — cooling is fine', '✅ স্বাভাবিক — কুলিং ঠিক আছে'), warn:L('⚠ Some slowdown — check the cooling', '⚠ কিছুটা ধীর হয়েছে — কুলিং দেখুন'), bad:L('❌ Big slowdown — cooling problem', '❌ অনেক ধীর হয়েছে — কুলিং-এ সমস্যা')}[hot ? '' : cls]
    || L(`🌡 Stopped at ${hot}°C — check the cooling`, `🌡 ${bnD(hot)}°C-এ থামানো হয়েছে — কুলিং দেখুন`);
  const normal = L(`Normal for ${mins} min: up to ${lim.ok}%`, `${bnD(mins)} মিনিটে স্বাভাবিক: ${bnD(lim.ok)}% পর্যন্ত`);
  const advice = hot ? L('The laptop stayed very hot, about the limit of most processors, so the test stopped by itself. Put it on a hard, flat surface, let it cool for 10 minutes and run the test again. If it stops again: clean the fan and renew the thermal paste, or ask for a lower price.', 'ল্যাপটপ খুব বেশি গরম হয়েই থাকছিল, বেশিরভাগ প্রসেসরের সীমার কাছে, তাই টেস্ট নিজে থেমেছে। শক্ত সমান জায়গায় রেখে ১০ মিনিট ঠান্ডা হতে দিন, তারপর আবার চালান। আবার থামলে ফ্যান পরিষ্কার আর নতুন থার্মাল পেস্ট লাগবে, নয়তো দাম কমাতে বলুন।')
    : {ok:L('The processor kept its speed under full load. The fan and thermal paste are working well — fine for long work sessions.', 'পুরো চাপেও প্রসেসর তার স্পিড ধরে রেখেছে। ফ্যান আর থার্মাল পেস্ট ভালো কাজ করছে — লম্বা সময় কাজের জন্য ঠিক আছে।'),
    warn:L(`The processor slowed down because it got hot. On thin laptops a little is normal${lim.perf ? '' : ' (U series)'}, but cleaning the fan and new thermal paste may help. Run the 10-minute test to be sure.`, `গরম হওয়ায় প্রসেসর কিছুটা ধীর হয়েছে। পাতলা ল্যাপটপে অল্প হওয়া স্বাভাবিক, তবে ফ্যান পরিষ্কার আর নতুন থার্মাল পেস্ট দিলে ভালো হতে পারে। নিশ্চিত হতে ১০ মিনিটের টেস্ট চালান।`),
    bad:L('The processor lost a lot of speed — the fan is dirty, the thermal paste is dry or the fan is weak. Ask for servicing or a lower price.', 'প্রসেসর অনেক স্পিড হারিয়েছে — ফ্যানে ধুলো, থার্মাল পেস্ট শুকনো বা ফ্যান দুর্বল। সার্ভিসিং করে দিতে বলুন, নয়তো দাম কমাতে বলুন।')}[cls];
  return {drop:d, cls, label, normal, advice, lim, hot:hot || null, score:cls === 'ok' ? 1 : cls === 'warn' ? 0.6 : 0.2,
          scale:L(`${lim.ok}–${lim.warn}%: check cooling · over ${lim.warn}%: cooling problem`, `${bnD(lim.ok)}–${bnD(lim.warn)}%: কুলিং দেখুন · ${bnD(lim.warn)}%-এর বেশি: কুলিং-এ সমস্যা`)};
};

/* saved stress result → verdict (v3.2 stores drop/dur; v3.1 only had the text "3 min, speed drop 22%") */
AR.stressInfo = function (s, c) {
  if (!s) return null;
  let drop = s.drop, dur = s.dur, m;
  if (drop == null && (m = /drop (\d+)%/.exec(s.en || ''))) drop = +m[1];
  if (dur == null && (m = /(\d+(?:\.\d+)?) min/.exec(s.en || ''))) dur = Math.round(+m[1] * 60);
  if (drop == null || !(dur > 0)) return null;
  const v = AR.stressVerdict(drop, dur, c, +s.hot || 0);
  v.dur = dur; v.mins = Math.max(1, Math.round(dur / 60)); v.first = s.first || null; v.last = s.last || null;
  return v;
};

/* =====================================================================
   Battery: who made it, cycle count, and does it match the laptop's age?
   Age = display-panel year (EDID), else processor release year.
   One cycle = 100% of the battery used in total (e.g. 50% + 50%).
   Typical: ~30–100 cycles/year mostly on charger, 100–200 mixed, 250–300 daily on battery;
   most batteries are rated 300–1000 cycles. A swapped battery is not bad in itself,
   so only a copy (blank/generic maker) costs points; everything else is a remark.
   ===================================================================== */
const CELL_MAKERS = [
  [/^(smp|simplo)/i, 'Simplo'], [/^(lgc|lges|lg ?chem|lg ?energy|lg\b)/i, 'LG Chem'], [/^(sdi|samsung)/i, 'Samsung SDI'],
  [/^sanyo/i, 'Sanyo (Panasonic)'], [/^(panasonic|pana\b)/i, 'Panasonic'], [/^(sony|murata)/i, 'Sony / Murata'],
  [/^(swd|sunwoda)/i, 'Sunwoda'], [/^(cpt|celxpert)/i, 'Celxpert'], [/^byd/i, 'BYD'], [/^(dp|dynapack)\b/i, 'Dynapack'],
  [/^cosmx/i, 'COSMX'], [/^atl\b/i, 'ATL (Amperex)'], [/^(dsy|desay)/i, 'Desay'], [/^scud/i, 'SCUD'], [/^(sunwoda|swd)/i, 'Sunwoda'],
  [/^(hewlett|hp\b)/i, 'HP'], [/^dell/i, 'Dell'], [/^lenovo/i, 'Lenovo'], [/^asus/i, 'ASUS'], [/^acer/i, 'Acer'],
  [/^(msi|micro-star)/i, 'MSI'], [/^apple/i, 'Apple'], [/^(microsoft|surface)/i, 'Microsoft']];
AR.GENERIC_BATT = /^(|generic|unknown|oem|notebook|battery|li-?ion|lion|default|none|n\/?a|null|[0x]+|\d+|123.*|abc.*|china|compatible)$/i;
AR.battMaker = function (raw) {
  const s = String(raw || '').trim();
  if (AR.GENERIC_BATT.test(s)) return {raw:s, name:'', generic:true, known:false};
  const hit = CELL_MAKERS.find(([re]) => re.test(s));
  return {raw:s, name:hit ? hit[1] : s, generic:false, known:!!hit};
};
AR.batteryCheck = function (c) {
  const bt = c.battery; if (!bt) return null;
  const hRaw = c.battHealth, h = hRaw != null ? Math.min(100, hRaw) : null;
  const cyc = +bt.cycles > 0 ? +bt.cycles : null;
  const mk = AR.battMaker(bt.maker);
  const my = AR.madeYear(c), baseYear = my.year;        // v3.2: serial / model generation / processor, not the panel alone
  const age = baseYear ? Math.max(1, AR.NOW_YEAR - baseYear) : null;
  const bm = String(bt.manufactured || '').match(/\b(19|20)\d\d\b/), battYear = bm ? +bm[0] : null;
  const ageTxt = age == null ? '' : L(`~${age} yr${age === 1 ? '' : 's'} (made ~${baseYear}, ${my.srcTxt})`,
                                      `~${bnD(age)} বছর (তৈরি ~${bnD(baseYear)}, ${my.srcTxt})`);
  const ageOld = age == null ? '' : L(`~${age}-year-old`, `~${bnD(age)} বছর পুরনো`);
  const notes = []; let verdict = 'ok';
  const set = v => { const rank = {ok:0, unknown:0, replaced:1, odd:2, worn:2, copy:3}; if (rank[v] > rank[verdict]) verdict = v; };
  if (mk.generic) { set('copy'); notes.push(L('Battery maker is blank or generic: probably a copy (non-original) battery.', 'ব্যাটারির মেকারের নাম ফাঁকা বা জেনেরিক: সম্ভবত কপি (নন-অরিজিনাল) ব্যাটারি।')); }
  if (AR.brandOf(c) === 'Dell' && bt.id && !/^dell\b/i.test(String(bt.id).trim())) { set('odd'); notes.push(L(`Battery name "${esc(bt.id)}" does not start with DELL: may not be an original Dell battery.`, `ব্যাটারির নাম "${esc(bt.id)}" DELL দিয়ে শুরু নয়: অরিজিনাল Dell ব্যাটারি নাও হতে পারে।`)); }
  if (battYear && baseYear) {
    if (battYear >= baseYear + 2) { set('replaced'); notes.push(L(`Battery made in ${battYear}, laptop around ${baseYear}: the battery was replaced later.`, `ব্যাটারি তৈরি ${bnD(battYear)} সালে, ল্যাপটপ ${bnD(baseYear)}-এর দিকে: ব্যাটারি পরে বদলানো হয়েছে।`)); }
    else if (battYear <= baseYear - 2) { set('odd'); notes.push(L(`Battery (${battYear}) is older than the laptop (${baseYear}): old-stock or used battery.`, `ব্যাটারি (${bnD(battYear)}) ল্যাপটপের (${bnD(baseYear)}) চেয়েও পুরনো: পুরনো স্টক বা ব্যবহৃত ব্যাটারি।`)); }
  }
  let perYear = null, use = '';
  if (age != null && cyc != null) {
    perYear = Math.round(cyc / age);
    use = (cyc <= 30 && age >= 2) ? '' : perYear <= 100 ? L('light use', 'হালকা ব্যবহার') : perYear <= 200 ? L('normal use', 'স্বাভাবিক ব্যবহার') : perYear <= 300 ? L('heavy use', 'বেশি ব্যবহার') : L('very heavy use', 'খুব বেশি ব্যবহার');
    if (cyc <= 30 && age >= 2) {
      if (h == null || h >= 90) { set('replaced'); notes.push(L(`Only ${cyc} cycles on a ${ageOld} laptop: the battery was likely replaced recently.`, `${ageOld} ল্যাপটপে মাত্র ${bnD(cyc)} সাইকেল: ব্যাটারি সম্ভবত সম্প্রতি বদলানো।`)); }
      else { set('odd'); notes.push(L(`Only ${cyc} cycles but health is ${h}%: refurbished battery or a reset counter.`, `মাত্র ${bnD(cyc)} সাইকেল, অথচ হেলথ ${bnD(h)}%: রিফার্বিশড ব্যাটারি, বা কাউন্টার রিসেট করা।`)); }
    }
  } else if (age != null && cyc == null && h != null && h >= 97 && age >= 3) {
    set('replaced'); notes.push(L(`Health ${h}% on a ${ageOld} laptop (cycle count not reported): the battery was likely replaced.`, `${ageOld} ল্যাপটপে হেলথ ${bnD(h)}% (সাইকেল জানা যায়নি): ব্যাটারি সম্ভবত বদলানো।`));
  }
  if (h != null && age != null && !(cyc != null && cyc <= 30)) {
    const C = cyc != null ? cyc : 120 * age;                       // unknown cycles → assume ~120 a year
    const hi = 100 - 0.015 * C - 0.5 * age, lo = 100 - 0.08 * C - 4 * age;
    if (h > hi + 5 && cyc != null && verdict === 'ok') { set('odd'); notes.push(L(`Health ${h}% is too high for ${cyc} cycles on a ${ageOld} laptop: re-celled, replaced or misreported battery.`, `${ageOld} ল্যাপটপে ${bnD(cyc)} সাইকেলের পরে হেলথ ${bnD(h)}% স্বাভাবিকের চেয়ে বেশি: সেল বদলানো, ব্যাটারি বদলানো, বা ভুল রিপোর্ট।`)); }
    if (h < lo - 3) { set('worn'); notes.push(L(`Worn faster than normal for its age and cycles (heat damage or poor quality).`, `বয়স আর সাইকেলের তুলনায় স্বাভাবিকের চেয়ে বেশি ক্ষয় হয়েছে (গরমে ক্ষতি বা নিম্নমানের ব্যাটারি)।`)); }
  }
  if (cyc != null && cyc > 800) notes.push(L(`${cyc} cycles: near the end of a battery's normal life (300–1000).`, `${bnD(cyc)} সাইকেল: ব্যাটারির স্বাভাবিক আয়ুর (৩০০–১০০০) প্রায় শেষ।`));
  if (verdict === 'ok' && (age == null || (cyc == null && h == null))) verdict = 'unknown';
  if (verdict === 'ok') notes.unshift(cyc != null ? L(`Health and cycles match a ${ageOld} laptop.`, `হেলথ আর সাইকেল ${ageOld} ল্যাপটপের সাথে মিলে যাচ্ছে।`)
                                          : L(`Health matches a ${ageOld} laptop (cycle count not reported).`, `হেলথ ${ageOld} ল্যাপটপের সাথে মিলে যাচ্ছে (সাইকেল জানা যায়নি)।`));
  const label = {ok:L('✔ Matches laptop age', '✔ বয়সের সাথে মিলে'), replaced:L('🔄 Likely replaced', '🔄 সম্ভবত বদলানো'), copy:L('⚠ Possibly a copy battery', '⚠ সম্ভবত কপি ব্যাটারি'),
                 worn:L('⚠ Worn faster than normal', '⚠ স্বাভাবিকের চেয়ে বেশি ক্ষয়'), odd:L('❓ Does not add up', '❓ হিসাব মিলছে না'), unknown:L('Not enough data', 'যথেষ্ট তথ্য নেই')}[verdict];
  const cls = {ok:'ok', replaced:'info', copy:'warn', worn:'warn', odd:'warn', unknown:'na'}[verdict];
  return {maker:mk, name:String(bt.id || '').trim(), cycles:cyc, health:h, age, ageTxt, baseYear, panelYear:my.panel, battYear, perYear, use, verdict, label, cls, notes, wh:AR.batteryWh(c)};
};
/* "301 cycles · Simplo (SMP)" — one short line used next to the battery % */
AR.batteryLine = function (bc) {
  if (!bc) return '';
  const cy = bc.cycles != null ? L(`${bc.cycles} cycles`, `${bnD(bc.cycles)} সাইকেল`) + (bc.use ? ` (${bc.use})` : '') : L('cycles not reported', 'সাইকেল জানা যায়নি');
  const mk = bc.maker.generic ? L('maker unknown', 'মেকার অজানা') : esc(bc.maker.name) + (bc.maker.known && bc.maker.raw && bc.maker.raw.toLowerCase() !== bc.maker.name.toLowerCase() ? ` (${esc(bc.maker.raw)})` : '');
  return cy + ' · ' + mk;
};

/* ---------------- main drive in one line: size, type, health, speed ---------------- */
AR.isHdd = d => !!d && /hdd/i.test(d.media || '');
// "Total" counters include errors the drive corrected by itself (normal on many hard disks):
// only uncorrected ones are damage. unk = the drive does not say which kind they were.
AR.diskErrors = function (d) {
  const has = v => v != null && v !== '' && isFinite(+v), total = (+d.readErr || 0) + (+d.writeErr || 0);
  if (!has(d.readErrUnc) && !has(d.writeErrUnc)) return {unc:0, cor:0, unk:total};
  const unc = (+d.readErrUnc || 0) + (+d.writeErrUnc || 0);
  return {unc, cor:Math.max(0, total - unc), unk:0};
};
AR.diskHealthy = d => (!d.health || /healthy|ok/i.test(d.health)) && !AR.diskErrors(d).unc;
// NVMe link: {gen, now, lanes}; null = not an NVMe SSD, or Windows does not report it
AR.pcie = d => d && d.pcie && +d.pcie.gen >= 1 ? {gen:+d.pcie.gen, now:+d.pcie.now || null, lanes:+d.pcie.lanes || null} : null;
AR.diskType = function (d) {
  const all = (d.media || '') + ' ' + (d.bus || '') + ' ' + (d.name || ''), p = AR.pcie(d);
  if (p) return 'NVMe SSD · Gen ' + p.gen;
  if (/nvme/i.test((d.bus || '') + ' ' + (d.name || ''))) return 'NVMe SSD';
  if (/ssd/i.test(all)) return /sata/i.test(d.bus || '') ? 'SATA SSD' : 'SSD';
  return AR.isHdd(d) ? 'HDD' : L('drive', 'ড্রাইভ');
};
// one line about the generation; '' for a hard disk
AR.genText = function (d) {
  if (!d || AR.isHdd(d)) return '';
  const p = AR.pcie(d);
  if (p) {
    const ln = p.lanes ? ' x' + p.lanes : '';
    return p.now && p.now < p.gen
      ? L(`PCIe Gen ${p.gen}${ln} SSD, running at Gen ${p.now} speed now`, `PCIe Gen ${p.gen}${ln} SSD, এখন Gen ${p.now} গতিতে চলছে`)
      : `PCIe Gen ${p.gen}${ln}`;
  }
  if (/^SATA$/i.test(d.bus || '')) return L('SATA (PCIe Gen 3 / 4 does not apply)', 'SATA (এতে PCIe Gen 3 / 4 হয় না)');
  if (/nvme|raid/i.test((d.bus || '') + ' ' + (d.name || ''))) return L('PCIe generation: not reported by this laptop', 'PCIe জেনারেশন: এই ল্যাপটপ জানায় না');
  return '';
};
// drive speed: the SSD check in the report; files saved before v4.2 have a scan-time value
AR.diskSpeed = function (c) {
  const t = c.tests ? (c.tests() || {}).disk : null, v = t ? AR.diskVerdict(t, AR.isHdd(c.mainDisk)) : null;
  if (v) return {mbps:v.avg, rMbps:t.cached ? null : v.rAvg, low:v.low};
  const o = c.D.speed; return o && +o.mbps > 0 ? {mbps:+o.mbps, rMbps:null, low:null} : null;
};
AR.diskSpec = function (c) {
  const d = c.mainDisk; if (!d) return null;
  const hdd = AR.isHdd(d), e = AR.diskErrors(d);
  const wear = !hdd && d.wear != null && d.wear !== '' && +d.wear >= 0 && +d.wear <= 100 ? +d.wear : null;   // hard disks have no wear figure
  const healthy = !d.health || /healthy|ok/i.test(d.health), pct = wear != null ? 100 - wear : null;
  const cls = !healthy || e.unc ? 'bad' : e.unk || (pct != null && pct < 50) ? 'warn' : 'ok', sp = AR.diskSpeed(c);
  return {sizeGB:+d.sizeGB || 0, type:AR.diskType(d), gen:AR.genText(d), healthPct:pct, healthy, errs:e.unc, cls, mbps:sp ? sp.mbps : null, rMbps:sp ? sp.rMbps : null,
          count:c.internalDisks.length, totalGB:c.diskTotal, others:c.internalDisks.filter(x => x !== d).map(x => `${x.sizeGB} GB ${AR.diskType(x)}`)};
};

/* ---------------- key specs that are highlighted on every page ---------------- */
AR.keySpecs = function (c) {
  const h = c.battHealth != null ? Math.min(100, c.battHealth) : null;
  const m = c.CI.model, t = c.CI.tier;
  // "i7-10610U" already says the tier; "5850U" / "155H" need it in front ("Ryzen 7 5850U", "Ultra 7 155H")
  const cpu = m ? (/^[im]\d-/i.test(m) || !t || m.toLowerCase().startsWith(t.toLowerCase()) ? m : t + (c.CI.line === 'Ryzen AI' && c.CI.suffix === 'HX' ? ' HX ' : ' ') + m) : String(c.CPU.name || '').replace(/\s*@.*$/, '').trim();
  return {cpu,
          cpuSub: [c.CI.tier, c.CI.genLabel].filter(Boolean).join(' · '),
          ramGB: c.ramGB || null, ramMHz: c.ramMHz || null, ramType: c.ramType || '',
          batt: h, battCls: h == null ? 'na' : h >= 80 ? 'ok' : h >= 60 ? 'warn' : 'bad',
          noBattery: !!(c.isLaptop && !c.B.present), wh: AR.batteryWh(c),
          model: AR.friendlyName(c), brand: AR.brandOf(c), serial: String((c.S || {}).serial || '').trim(), made: AR.madeYear(c),
          inches: c.mainScreen ? c.mainScreen.inches : null, res: (arr(c.D.gpu).map(g => String(g.res || '')).find(r => /^\d+ x \d+$/.test(r)) || '').replace(' x ', '×'),
          disk: AR.diskSpec(c)};
};

/* ---------------- names & identity (model numbers, serial) ---------------- */
AR.brandOf = function (c) {
  const m = (c.S.manufacturer || '') + ' ' + (c.S.model || '');
  if (/dell|alienware/i.test(m)) return 'Dell';
  if (/\bhp\b|hewlett/i.test(m)) return 'HP';
  if (/lenovo/i.test(m)) return 'Lenovo';
  if (/asus/i.test(m)) return 'ASUS';
  if (/acer/i.test(m)) return 'Acer';
  if (/msi|micro-star/i.test(m)) return 'MSI';
  if (/microsoft/i.test(m)) return 'Microsoft';
  if (/samsung/i.test(m)) return 'Samsung';
  if (/toshiba|dynabook/i.test(m)) return 'Dynabook';
  if (/apple/i.test(m)) return 'Apple';
  return (c.S.manufacturer || '').replace(/\s*(inc\.?|corporation|co\.?,? ?ltd\.?|computer.*)$/i, '').trim();
};
AR.friendlyName = function (c) {
  const brand = AR.brandOf(c);
  let model = c.S.model || '';
  if (brand === 'Lenovo' && c.S.productVersion && !/^(none|lenovo)$/i.test(c.S.productVersion)) model = c.S.productVersion; // Lenovo: Model = machine type
  model = model.replace(/_?ASUSLaptop/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  model = model.replace(new RegExp('^' + brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+', 'i'), '').replace(/\s+Notebook PC$/i, '');
  return ((brand ? brand + ' ' : '') + model).trim() || L('Unknown laptop', 'অজানা ল্যাপটপ');
};
AR.cleanSku = function (c) {
  const s = String(c.S.sku || '').trim();
  return (!s || /^(none|default string|to be filled.*|sku|not applicable)$/i.test(s) || /^LENOVO_MT_/i.test(s)) ? '' : s;
};
AR.expressServiceCode = function (tag) {
  const t = String(tag || '').trim().toUpperCase();
  if (!/^[0-9A-Z]{5,7}$/.test(t)) return '';
  const v = parseInt(t, 36);
  return isFinite(v) ? String(v) : '';
};
AR.serialUsable = c => c.S.serial && !AR.GENERIC_SERIAL.test(String(c.S.serial).trim());
AR.identity = function (c) {
  const brand = AR.brandOf(c), S = c.S;
  const rows = [];
  rows.push({k:L('Laptop model', 'ল্যাপটপের মডেল'), v:AR.friendlyName(c)});
  if (brand === 'Lenovo' && S.model) rows.push({k:L('Machine type / model (MTM)', 'মেশিন টাইপ / মডেল (MTM)'), v:S.model, copy:true});
  if (AR.cleanSku(c)) rows.push({k:brand === 'HP' ? L('Product number (P/N)', 'প্রোডাক্ট নম্বর (P/N)') : L('SKU / product number', 'SKU / প্রোডাক্ট নম্বর'), v:AR.cleanSku(c), copy:true});
  rows.push({k:brand === 'Dell' ? L('Service Tag (serial)', 'সার্ভিস ট্যাগ (সিরিয়াল)') : L('Serial number', 'সিরিয়াল নম্বর'), v:S.serial || '', copy:true, big:true});
  if (brand === 'Dell') { const esc2 = AR.expressServiceCode(S.serial); if (esc2) rows.push({k:L('Express Service Code', 'এক্সপ্রেস সার্ভিস কোড'), v:esc2, copy:true}); }
  if (S.board && S.board.trim()) rows.push({k:L('Motherboard model', 'মাদারবোর্ড মডেল'), v:S.board + (S.boardVersion && !/^(none|default string|to be filled.*)$/i.test(S.boardVersion) ? ' · ' + S.boardVersion : '')});
  if (c.CI.model || c.CPU.name) rows.push({k:L('Processor model', 'প্রসেসর মডেল'), v:AR.keySpecs(c).cpu || c.CPU.name});
  if (c.mainDisk && c.mainDisk.sn) rows.push({k:L('Main drive serial', 'মেইন ড্রাইভের সিরিয়াল'), v:c.mainDisk.sn});
  if (S.uuid && !/^(0{8}-|F{8}-)/i.test(S.uuid)) rows.push({k:'UUID', v:S.uuid});
  return rows;
};

/* ---------------- warranty links (official sites) ---------------- */
AR.warranty = function (c) {
  const brand = AR.brandOf(c), sn = encodeURIComponent(String(c.S.serial || '').trim());
  const W = {
    Dell:     {url:'https://www.dell.com/support/home/en-us/product-support/servicetag/' + sn + '/overview', prefilled:true,
               how:L('The Service Tag is filled in automatically. Open "Warranty" on the page.', 'সার্ভিস ট্যাগ নিজে থেকেই বসে যাবে। পেজে "Warranty" অংশ দেখুন।')},
    HP:       {url:'https://support.hp.com/us-en/check-warranty', prefilled:false,
               how:L('Choose country "Bangladesh", paste the serial (already copied) and press Check warranty. HP may also ask for the product number shown above.', 'দেশ "Bangladesh" বেছে নিন, সিরিয়াল পেস্ট করুন (কপি করা আছে), তারপর Check warranty চাপুন। HP প্রোডাক্ট নম্বরও চাইতে পারে, সেটা উপরে দেওয়া আছে।')},
    Lenovo:   {url:'https://pcsupport.lenovo.com/warranty-lookup', prefilled:false,
               how:L('Paste the serial (already copied) and press Submit.', 'সিরিয়াল পেস্ট করুন (কপি করা আছে), তারপর Submit চাপুন।')},
    ASUS:     {url:'https://www.asus.com/support/warranty-status-inquiry/', prefilled:false,
               how:L('Paste the serial (already copied), choose the country and search.', 'সিরিয়াল পেস্ট করুন (কপি করা আছে), দেশ বেছে নিয়ে সার্চ করুন।')},
    Acer:     {url:'https://www.acer.com/us-en/support', prefilled:false, how:L('Paste the serial into "Warranty / product support".', '"Warranty / product support"-এ সিরিয়াল পেস্ট করুন।')},
    MSI:      {url:'https://www.msi.com/support', prefilled:false, how:L('Use "Warranty check" and paste the serial.', '"Warranty check" খুলে সিরিয়াল পেস্ট করুন।')},
    Microsoft:{url:'https://support.microsoft.com/', prefilled:false, how:L('Sign in to "My devices" and add the serial.', '"My devices"-এ সাইন ইন করে সিরিয়াল যোগ করুন।')}
  }[brand];
  return W ? Object.assign({brand}, W) : {brand, url:'', prefilled:false, how:L('Search the brand’s official support site with the serial number.', 'ব্র্যান্ডের অফিশিয়াল সাপোর্ট সাইটে সিরিয়াল দিয়ে খুঁজুন।')};
};
AR.BIOS_KEYS = {
  Dell:['F2', 'F12 → Diagnostics (ePSA)'], HP:['F10 (Esc → F10)', 'Esc → F2 (HP PC Hardware Diagnostics)'],
  Lenovo:['ThinkPad: F1 · IdeaPad/Legion: F2 / Novo', 'ThinkPad: F10 · Lenovo Vantage app'], ASUS:['F2 / Del', 'MyASUS → System Diagnosis'],
  Acer:['F2', 'Acer Care Center'], MSI:['Del', 'MSI Center'], Microsoft:['Volume-Up + Power', 'Surface Diagnostic Toolkit'],
  Samsung:['F2', '—'], Dynabook:['F2', '—']
};

/* =====================================================================
   Seller-claim matcher (claims = {cTier, cGen, cModel, cRam, cDisk, cScreen, cCond, cPrice})
   ===================================================================== */
AR.checkClaims = function (c, claims) {
  const res = [], cl = claims || {}, CI = c.CI;
  const tier = cl.cTier || '', gen = cl.cGen || '';
  const model = AR.toAscii(cl.cModel).trim().toLowerCase().replace(/[\s-]/g, '');
  const ram = +AR.toAscii(cl.cRam), disk = +AR.toAscii(cl.cDisk), scr = +AR.toAscii(cl.cScreen);
  if (tier || gen || model) {
    const have = CI.raw.toLowerCase().replace(/[\s-]/g, '');
    let ok = true; const why = [];
    if (model && !have.includes(model)) { ok = false; why.push(L('model differs', 'মডেল মেলেনি')); }
    if (tier && (CI.tier || '').toLowerCase() !== tier.toLowerCase()) { ok = false; why.push(L('tier differs', 'টায়ার আলাদা')); }
    if (gen && CI.gen !== +gen) { ok = false; why.push(L('generation differs', 'জেনারেশন আলাদা')); }
    res.push({ok, key:'cpu', label:L('Processor', 'প্রসেসর'), said:[tier, gen ? L('gen/series ', 'জেন/সিরিজ ') + num(gen) : '', model].filter(Boolean).join(' · '),
              real:`${CI.tier || '?'}${CI.genLabel ? ' · ' + CI.genLabel : ''} (${c.CPU.name || '?'})`, why:why.join(', ')});
  }
  if (ram > 0) {
    const ok = Math.abs(c.ramGB - ram) <= (c.RAM.totalGB ? 0.6 : 1.2);
    res.push({ok, key:'ram', label:L('RAM', 'র‍্যাম'), said:num(ram) + ' GB', real:num(c.ramGB) + ' GB'});
  }
  if (disk > 0) {
    const ok = c.internalDisks.some(x => Math.abs(x.sizeGB - disk) / disk <= 0.08) || Math.abs(c.diskTotal - disk) / disk <= 0.08;
    res.push({ok, key:'disk', label:L('Storage', 'স্টোরেজ'), said:num(disk) + ' GB', real:c.internalDisks.map(x => num(x.sizeGB) + ' GB ' + (x.media || '')).join(' + ') || '?'});
  }
  if (scr > 0 && c.mainScreen) {
    const ok = Math.abs(c.mainScreen.inches - scr) <= 0.7;
    res.push({ok, key:'screen', label:L('Screen', 'স্ক্রিন'), said:num(scr) + '"', real:'≈ ' + num(c.mainScreen.inches) + '"'});
  }
  if (cl.cCond === 'new' || cl.cCond === 'used') {
    const u = AR.usage(c), isNew = cl.cCond === 'new';
    res.push({ok:!(isNew && u.used), na:isNew && u.used == null, key:'cond', label:L('Condition', 'অবস্থা'), said:isNew ? L('new', 'নতুন') : L('used', 'পুরোনো'),
      real:(u.used ? L('used', 'ব্যবহার করা') : u.used === false ? L('no sign of use', 'ব্যবহারের চিহ্ন নেই') : L('this laptop does not report it', 'এই ল্যাপটপ জানায় না')) + (u.txt ? ': ' + u.txt : ''), why:''});
  }
  return res;
};
/* v4.3: how much has it been used? Drive hours and battery cycles; a new laptop has only a few of each from the factory
   and first setup. used = true / false / null (nothing reported). A new drive in an old laptop hides the hours, so say what was read. */
AR.USED_FROM = {hours:100, cycles:20};
AR.usage = function (c) {
  const h = c.internalDisks.map(x => x.powerOnHours).filter(v => v != null && v !== '' && +v >= 0).map(Number);
  const cy = c.battery && +c.battery.cycles > 0 ? +c.battery.cycles : null, hours = h.length ? Math.max(...h) : null;
  const txt = [hours != null ? L(`drive on for ${hours} hours`, `ড্রাইভ চলেছে ${bnD(hours)} ঘণ্টা`) : '', cy ? L(`battery ${cy} cycles`, `ব্যাটারি ${bnD(cy)} সাইকেল`) : ''].filter(Boolean).join(', ');
  return {hours, cycles:cy, txt, used:hours == null && cy == null ? null : hours >= AR.USED_FROM.hours || cy >= AR.USED_FROM.cycles};
};

/* =====================================================================
   Warning-sign engine → [[level, html], ...]   level: stop | warn | info
   ===================================================================== */
AR.flags = function (c, claimResults, state) {
  const F = [], {S, B, W, E, SEC, CORP, BP, D, CI} = c;
  arr(claimResults).filter(r => !r.ok).forEach(r => F.push(['stop', L(`<b>${r.label}</b> does not match the seller's claim. Said ${esc(r.said)}, actually ${esc(r.real)}.`, `বিক্রেতার দাবির সাথে <b>${r.label}</b> মেলেনি। বলেছে ${esc(r.said)}, আছে ${esc(r.real)}।`)]));
  if (BP.checked && BP.set) F.push(['stop', L(`<b>A BIOS password is set</b> (${esc(BP.vendor)}${BP.detail ? ': ' + esc(BP.detail) : ''}). Do not buy unless the seller removes it in front of you.`, `<b>BIOS পাসওয়ার্ড সেট করা আছে</b> (${esc(BP.vendor)}${BP.detail ? ': ' + esc(BP.detail) : ''})। বিক্রেতা সামনে বসে সরাতে না পারলে কিনবেন না।`)]);
  if (CORP.autopilotTenant) F.push(['stop', L(`<b>Registered in a company's Autopilot</b> (${esc(CORP.autopilotTenant)}). This lock stays even after a fresh Windows install: setup will ask for the company login. To confirm: reset Windows while connected to the internet. If a company sign-in page appears, do not buy.`, `<b>কোম্পানির Autopilot-এ রেজিস্টার্ড</b> (${esc(CORP.autopilotTenant)})। নতুন Windows দিলেও এই লক যায় না, সেটআপে কোম্পানির লগইন চাইবে। যাচাই করতে: ইন্টারনেট চালু রেখে Windows রিসেট করুন। কোম্পানির সাইন-ইন পেজ এলে কিনবেন না।`)]);
  c.internalDisks.forEach(x => {
    const e = AR.diskErrors(x), nm = esc(x.name);
    if (!AR.diskHealthy(x)) F.push(['stop', L(`<b>Storage problem:</b> ${nm}. Health ${esc(x.health || '?')}, ${e.unc} read/write errors the drive could not correct.`, `<b>স্টোরেজ সমস্যা:</b> ${nm}। হেলথ ${esc(x.health || '?')}, ঠিক করা যায়নি এমন রিড/রাইট এরর ${bnD(e.unc)}টা।`)]);
    else if (e.unk) F.push(['warn', L(`<b>Drive errors:</b> ${nm} reports ${e.unk} read/write errors, but not whether it corrected them. Run the SSD test below.`, `<b>ড্রাইভে এরর:</b> ${nm} ${bnD(e.unk)}টা রিড/রাইট এরর জানাচ্ছে, তবে সেগুলো ঠিক হয়েছে কিনা জানায়নি। নিচের SSD টেস্ট চালান।`)]);
    else if (e.cor) F.push(['info', L(`${nm}: the drive corrected ${e.cor} read/write errors by itself. No data was lost.`, `${nm}: ${bnD(e.cor)}টা রিড/রাইট এরর ড্রাইভ নিজেই ঠিক করেছে। কোনো ডেটা নষ্ট হয়নি।`)]);
  });
  // v4.1: RAM and SSD test results
  const md = D.memdiag, tq = (state && state.tests) || {};
  if (md && md.ok === false) F.push(['stop', L(`<b>RAM errors:</b> Windows Memory Diagnostic found memory errors (${esc(md.date)}). Faulty RAM causes crashes and lost files — replace the RAM stick before buying, or do not buy if it is soldered.`, `<b>র‍্যাম এরর:</b> Windows মেমরি ডায়াগনস্টিক র‍্যামে এরর পেয়েছে (${esc(md.date)})। খারাপ র‍্যামে কম্পিউটার হ্যাং হয়, ফাইল নষ্ট হয় — কেনার আগে র‍্যাম বদলান, বোর্ডে লাগানো হলে কিনবেন না।`)]);
  if (tq.ram && +tq.ram.errors > 0) F.push(['stop', L(`<b>RAM errors:</b> the quick RAM test found ${tq.ram.errors} wrong value(s). Run the full Windows memory test to confirm.`, `<b>র‍্যাম এরর:</b> দ্রুত র‍্যাম টেস্টে ${bnD(tq.ram.errors)}টা ভুল মান পাওয়া গেছে। নিশ্চিত হতে Windows-এর পুরো মেমরি টেস্ট চালান।`)]);
  if (tq.disk && +tq.disk.bad > 0) F.push(['stop', L(`<b>SSD data errors:</b> ${tq.disk.bad} part(s) of the test file came back wrong. The drive can lose files — replace it.`, `<b>SSD ডেটা এরর:</b> টেস্ট ফাইলের ${bnD(tq.disk.bad)}টা অংশ ভুল ফেরত এসেছে। ড্রাইভে ফাইল নষ্ট হতে পারে — বদলাতে হবে।`)]);
  // Computrace/Absolute lives in the BIOS and re-installs itself after a fresh Windows, so it stays orange
  if (CORP.computrace) F.push(['warn', L('Absolute/Computrace tracking software found. It lives in the BIOS and comes back after a fresh Windows install; the previous owner (a company) may be able to track or lock the laptop. In the BIOS it should show "Disabled", not "Activated".', 'Absolute/Computrace ট্র্যাকিং প্রোগ্রাম পাওয়া গেছে। এটা BIOS-এ থাকে, নতুন Windows দিলেও ফিরে আসে। আগের মালিক (কোম্পানি) ল্যাপটপ ট্র্যাক বা লক করতে পারে। BIOS-এ এটা "Disabled" দেখানো উচিত, "Activated" নয়।')]);
  if (!AR.serialUsable(c)) F.push(['warn', L('The serial number is blank or generic. The motherboard may have been replaced or the real serial erased. Compare with the sticker underneath.', 'সিরিয়াল নম্বর ফাঁকা বা জেনেরিক। মাদারবোর্ড বদলানো হতে পারে, অথবা আসল সিরিয়াল মুছে ফেলা হয়েছে। নিচের স্টিকারের সাথে মিলিয়ে দেখুন।')]);
  if (c.isLaptop && !B.present) F.push(['warn', L('No battery detected. The battery is dead, removed, or its connector is faulty.', 'ব্যাটারি শনাক্ত হয়নি। ব্যাটারি নষ্ট, খোলা, অথবা কানেক্টরে সমস্যা আছে।')]);
  if (c.battHealth != null && c.battHealth < 60) F.push(['warn', L(`Battery health is only ${c.battHealth}%. It will need replacing soon; deduct that cost from the price.`, `ব্যাটারি হেলথ মাত্র ${bnD(c.battHealth)}%। শীঘ্রই ব্যাটারি বদলাতে হবে, সেই খরচ দাম থেকে বাদ দিন।`)]);
  const bc = AR.batteryCheck(c);   // maker + cycles vs the laptop's age
  if (bc && bc.verdict === 'copy') F.push(['warn', `<b>${L('Battery', 'ব্যাটারি')}: ${bc.label}</b> ` + bc.notes.join(' ')]);
  else if (bc && ['replaced', 'odd', 'worn'].includes(bc.verdict)) F.push(['info', `<b>${L('Battery', 'ব্যাটারি')}: ${bc.label}</b> ` + bc.notes.join(' ')]);
  const hw = arr(D.problemDevices).filter(x => AR.HW_FAULT_CODES.includes(+x.code));
  if (hw.length) F.push(['warn', L(`Possible hardware fault: ${hw.map(x => esc(x.name)).join(', ')}.`, `হার্ডওয়্যার সমস্যার সম্ভাবনা: ${hw.map(x => esc(x.name)).join(', ')}।`)]);
  if (+E.bsod > 1 || +E.whea > 0) F.push(['warn', L(`${+E.bsod || 0} blue screens and ${+E.whea || 0} hardware errors (WHEA) in the last 90 days. RAM, SSD or motherboard may be faulty.`, `গত ৯০ দিনে ${bnD(+E.bsod || 0)}বার ব্লু-স্ক্রিন আর ${bnD(+E.whea || 0)}টা হার্ডওয়্যার এরর (WHEA) হয়েছে। RAM, SSD বা মাদারবোর্ডে সমস্যা থাকতে পারে।`)]);
  if (W.activated === false && !W.oemKeyInBios) F.push(['warn', L('Windows is not activated and no original licence is stored in the BIOS. A licence may cost extra.', 'Windows অ্যাক্টিভ নয়, আর BIOS-এ কোনো অরিজিনাল লাইসেন্সও নেই। লাইসেন্সের জন্য আলাদা খরচ লাগতে পারে।')]);
  const spd = AR.diskSpeed(c); if (spd && +spd.mbps > 0 && +spd.mbps < 60) F.push(['warn', L(`Very slow drive write speed (${spd.mbps} MB/s). The drive may be weak or failing.`, `ড্রাইভে লেখার স্পিড খুব কম (${bnD(spd.mbps)} MB/s)। ড্রাইভ দুর্বল বা নষ্ট হয়ে আসছে।`)]);
  /* ---- blue info: good to know, no score penalty (a fresh Windows install removes these) ---- */
  if (c.biosOpen) F.push(['info', L('<b>BIOS open</b>: no BIOS password is set. OK ✔', '<b>BIOS খোলা</b>: কোনো BIOS পাসওয়ার্ড নেই। ঠিক আছে ✔')]);
  if (c.winUnofficial) F.push(['info', L('<b>Windows: Unofficial</b>', '<b>Windows: আনঅফিশিয়াল</b>')]);
  if (W.activated === false && W.oemKeyInBios) F.push(['info', L('Windows is not activated, but the original licence is stored in the BIOS. A fresh install activates it automatically.', 'Windows অ্যাক্টিভ নয়, তবে BIOS-এ অরিজিনাল লাইসেন্স আছে। নতুন করে Windows দিলে নিজে থেকেই অ্যাক্টিভ হবে।')]);
  // v4.3: Windows 10 support ended 14 Oct 2025; Microsoft's free extra security updates (needs sign-up) run to 12 Oct 2027
  if (/Windows 10/i.test(S.os || '') && !/LTS/i.test(S.os)) F.push(['info', L('<b>Windows 10:</b> Microsoft support has ended. Free security updates continue until October 2027, only after signing up in Windows Update. ', '<b>Windows 10:</b> Microsoft-এর সাপোর্ট শেষ। ফ্রি নিরাপত্তা আপডেট চলবে অক্টোবর ২০২৭ পর্যন্ত, তবে Windows Update-এ গিয়ে নাম লেখাতে হয়। ')
    + (CI.win11 === false ? L('This processor is <b>not supported by Windows 11</b>, so the laptop should cost less.', 'এই প্রসেসরে <b>Windows 11 সাপোর্ট নেই</b>, তাই দাম কম হওয়া উচিত।') : CI.win11 ? L('The processor supports Windows 11, the upgrade is free.', 'প্রসেসরে Windows 11 চলে, আপগ্রেড ফ্রি।') : L('See the "Windows 11 support" card before buying.', 'কেনার আগে "Windows 11 সাপোর্ট" কার্ডটা দেখুন।'))]);
  const removable = L(' Not a lock: a fresh Windows install removes it.', ' এটা লক নয়: নতুন Windows দিলে চলে যায়।');
  if (c.mdm.length) F.push(['info', L(`Company management (MDM/Intune) entry: ${c.mdm.map(esc).join(', ')}.`, `কোম্পানির ম্যানেজমেন্ট (MDM/Intune) এন্ট্রি: ${c.mdm.map(esc).join(', ')}।`) + removable]);
  if (CORP.azureJoined) F.push(['info', L(`Signed in to an office Microsoft (Entra/Azure AD) account${CORP.tenant ? ': ' + esc(CORP.tenant) : ''}.`, `অফিসের Microsoft (Entra/Azure AD) অ্যাকাউন্টে জয়েন করা${CORP.tenant ? ': ' + esc(CORP.tenant) : ''}।`) + removable]);
  if (CORP.domainJoined) F.push(['info', L(`Office network domain: ${esc(CORP.domain)}. It was an office laptop, so ask for ownership papers.`, `অফিসের নেটওয়ার্ক ডোমেইন: ${esc(CORP.domain)}। অফিসের ল্যাপটপ ছিল, মালিকানার কাগজ দেখুন।`) + removable]);
  if (CORP.workplaceJoined) F.push(['info', L('A work/school account is added (Settings → Accounts → Access work or school).', 'Work/school অ্যাকাউন্ট যোগ করা আছে (Settings → Accounts → Access work or school)।') + removable]);
  const bl = arr(SEC.bitlocker).filter(v => +v.protection === 1 || (v.conversion != null && +v.conversion !== 0));
  if (bl.length) F.push(['info', L(`BitLocker / device encryption is on (${bl.map(v => esc(String(v.drive || '').replace(/:$/, ''))).join(', ')}). A fresh Windows install removes it; if you keep this Windows, get the recovery key first.`, `BitLocker / ডিভাইস এনক্রিপশন চালু (${bl.map(v => esc(String(v.drive || '').replace(/:$/, ''))).join(', ')})। নতুন Windows দিলে চলে যায়; এই Windows রাখলে আগে রিকভারি কী নিয়ে নিন।`)]);
  // v3.2: a temperature reading can be wrong (often on HP), so it is orange "check" but costs no points
  const th = AR.thermalCheck(c, state && state.tests && state.tests.stress);
  if (th && th.stuck) F.push(['info', L(`The temperature sensor gives a fixed value (stayed ${th.t}°C during the stress test). Ignore the temperature on this laptop; judge cooling by the stress test.`, `তাপমাত্রার সেন্সর একটা স্থির মান দেয় (স্ট্রেস টেস্টেও ${bnD(th.t)}°C-এ আটকে ছিল)। এই ল্যাপটপে তাপমাত্রা উপেক্ষা করুন; কুলিং বিচার করুন স্ট্রেস টেস্ট দিয়ে।`), {key:'temp'}]);
  else if (th && th.live && th.cls !== 'ok') F.push(['warn', L(`<b>Too hot under load: up to ${th.live.max}°C</b> during the stress test (normal up to 95°C). Fan, dust or thermal paste need service.${state.tests.stress.hot ? ' The test stopped by itself for safety.' : ''}`, `<b>লোডে বেশি গরম: স্ট্রেস টেস্টে ${bnD(th.live.max)}°C পর্যন্ত</b> (স্বাভাবিক ৯৫°C পর্যন্ত)। ফ্যান, ধুলা বা থার্মাল পেস্টের সার্ভিস দরকার।${state.tests.stress.hot ? ' নিরাপত্তার জন্য টেস্ট নিজে থেমেছে।' : ''}`), {key:'temp'}]);
  else if (th && !th.live && th.cls !== 'ok') F.push(['warn', L(`<b>High temperature while not busy: ${th.t}°C</b> (normal 35–55°C). Feel the laptop and run the 3-minute stress test; the reading may be wrong.`, `<b>কিছু না চলা অবস্থায় তাপমাত্রা বেশি: ${bnD(th.t)}°C</b> (স্বাভাবিক ৩৫–৫৫°C)। ল্যাপটপে হাত দিয়ে দেখুন আর ৩ মিনিটের স্ট্রেস টেস্ট চালান; রিডিং ভুলও হতে পারে।`), {noScore:true, key:'temp'}]);
  const my = AR.madeYear(c);
  if (my.panelOld) F.push(['info', L(`<b>Display older than the laptop</b> (panel ${my.panel}, laptop ~${my.year}): old-stock or replaced panel. Check brightness, colours and dead pixels in the display test.`, `<b>ডিসপ্লে ল্যাপটপের চেয়ে পুরনো</b> (প্যানেল ${bnD(my.panel)}, ল্যাপটপ ~${bnD(my.year)}): পুরনো স্টকের প্যানেল বা ডিসপ্লে বদলানো। ডিসপ্লে টেস্টে উজ্জ্বলতা, রং আর ডেড পিক্সেল দেখুন।`), {key:'panel'}]);
  if (CI.year && AR.NOW_YEAR - CI.year >= 8) F.push(['info', L(`The processor design is about ${AR.NOW_YEAR - CI.year} years old. The price should reflect that.`, `প্রসেসরটা প্রায় ${bnD(AR.NOW_YEAR - CI.year)} বছর পুরনো ডিজাইনের। দাম সেই অনুযায়ী কম হওয়া উচিত।`)]);
  if (S.osInstall && (Date.now() - new Date(S.osInstall)) / 864e5 < 45) F.push(['info', L('Windows was reinstalled recently, so the old crash history is gone. Be sure to run the CPU stress test.', 'সম্প্রতি Windows নতুন করে দেওয়া হয়েছে, তাই পুরনো ক্র্যাশ ইতিহাস মুছে গেছে। স্ট্রেস টেস্ট অবশ্যই চালান।')]);
  if (!BP.checked) F.push(['info', L('For this brand a BIOS password cannot be detected by software. Enter the BIOS at start-up and check yourself (key in "Brand tips").', 'এই ব্র্যান্ডে BIOS পাসওয়ার্ড সফটওয়্যার দিয়ে ধরা যায় না। চালুর সময় BIOS-এ ঢুকে নিজে দেখুন (কী "ব্র্যান্ড টিপস"-এ আছে)।')]);
  if (!D.isAdmin) F.push(['info', L('Run without Administrator, so lock and encryption checks are incomplete.', 'অ্যাডমিন ছাড়া চালানো হয়েছে, তাই লক আর এনক্রিপশন চেক অসম্পূর্ণ।')]);
  const order = {stop:0, warn:1, info:2};
  return F.sort((a, b) => order[a[0]] - order[b[0]]);
};

/* =====================================================================
   Tests (interactive) — state.tests[key] = {en, bn, ok:0..1}
   ===================================================================== */
AR.TEST_KEYS = ['display', 'keys', 'pad', 'speaker', 'mic', 'cam', 'charger', 'stress', 'ram', 'disk'];   // v4.1: + RAM, SSD
AR.testLabel = k => ({display:L('Display', 'ডিসপ্লে'), keys:L('Keyboard', 'কিবোর্ড'), pad:L('Touchpad', 'টাচপ্যাড'), speaker:L('Speakers', 'স্পিকার'),
  mic:L('Microphone', 'মাইক'), cam:L('Camera', 'ক্যামেরা'), charger:L('Charger', 'চার্জার'), stress:L('CPU stress', 'প্রসেসর স্ট্রেস'), ram:L('RAM test', 'র‍্যাম টেস্ট'), disk:L('SSD test', 'SSD টেস্ট')})[k] || k;
AR.testsSummary = function (tests, c) {
  const t = tests || {}; let run = 0, sum = 0, passed = 0;
  AR.TEST_KEYS.forEach(k => {
    const v = t[k]; if (!v || typeof v.ok !== 'number') return;
    const sv = k === 'stress' ? AR.stressInfo(v, c) : null, ok = sv ? sv.score : v.ok;   // v3.2: stress judged by the limit for its duration (v4.1: RAM/SSD store their own score)
    run++; sum += ok; if (ok >= 0.9) passed++;
  });
  return {run, passed, total:AR.TEST_KEYS.length, score: run ? Math.round(sum / run * 100) : null};
};

/* =====================================================================
   Scoring model (0–100, higher = better). Transparent and explainable.
   ===================================================================== */
const TIER_BASE = {'i3':40,'i5':55,'i7':68,'i9':78,'Ultra 5':72,'Ultra 7':80,'Ultra 9':86,'Ultra X7':84,'Ultra X9':90,'Core 3':45,'Core 5':60,'Core 7':70,
  'Ryzen 3':42,'Ryzen 5':57,'Ryzen 7':70,'Ryzen 9':80,'Ryzen AI 5':74,'Ryzen AI 7':82,'Ryzen AI 9':90,'Ryzen AI Max':95,'Snapdragon':70,'Xeon':70};
AR.cpuScore = function (c) {
  const CI = c.CI, thr = +c.CPU.threads || 0;
  if (!c.CPU.name) return null;
  let base = TIER_BASE[CI.tier];
  if (base == null) base = CI.lowEnd ? 18 : 40;
  if (CI.line === 'Core 2') base = 5;
  const yearAdj = (CI.year && /^(Core i|Ryzen|Core m|Intel N|Celeron|Pentium)/.test(CI.line || CI.tier)) ? (CI.year - 2020) * 4 : 0;
  const s = CI.suffix || '';
  const seg = /^HX/.test(s) ? 10 : /^(H|HK|HQ|HS|MQ|QM)/.test(s) ? 6 : /^P/.test(s) ? 2 : /^Y/.test(s) ? -10 : 0;
  const thrAdj = thr ? clamp((thr - 8) * 0.8, -6, 8) : 0;
  return Math.round(clamp(base + yearAdj + seg + thrAdj - (CI.rebrand ? 6 : 0), 3, 100));
};
AR.batteryScore = function (c) {
  if (c.battHealth == null) return c.isLaptop && !c.B.present ? 0 : null;
  const cyc = c.battery && +c.battery.cycles > 0 ? +c.battery.cycles : 0;
  return clamp(c.battHealth - (cyc > 1000 ? 10 : cyc > 800 ? 5 : 0), 0, 100);   // very high cycle count = less life left
};
AR.storageScore = function (c, speed) {
  const d = c.mainDisk; if (!d) return null;
  if (!AR.diskHealthy(d)) return 5;
  let base = /nvme/i.test(d.bus) ? 95 : /ssd/i.test(d.media) ? 80 : /hdd/i.test(d.media) ? 35 : 60;
  const s = speed && +speed.mbps;
  if (s) base = (base + (s >= 1500 ? 100 : s >= 800 ? 90 : s >= 350 ? 75 : s >= 120 ? 50 : 25)) / 2;
  if (!AR.isHdd(d) && d.wear != null && d.wear !== '') base -= (+d.wear) / 2;
  if (+d.powerOnHours > 15000) base -= 10;
  const gb = c.diskTotal; base += gb < 200 ? -12 : gb < 400 ? -5 : gb >= 900 ? 5 : 0;
  return Math.round(clamp(base, 0, 100));
};
AR.ramScore = function (c) {
  const gb = c.ramGB; if (!gb) return null;
  let s = gb >= 32 ? 95 : gb >= 24 ? 86 : gb >= 16 ? 78 : gb >= 12 ? 62 : gb >= 8 ? 50 : gb >= 6 ? 35 : gb >= 4 ? 20 : 8;
  if (/DDR5/.test(c.ramType)) s += 5; else if (/DDR3|DDR2/.test(c.ramType)) s -= 8;
  const slots = +c.RAM.slots || 0; if (slots && c.mods.length < slots) s += 4;
  if (c.ramMHz) s += c.ramMHz >= 3200 ? 2 : c.ramMHz < 2400 ? -3 : 0;
  return Math.round(clamp(s, 0, 100));
};
AR.GRADE = s => s >= 80 ? 'A' : s >= 65 ? 'B' : s >= 50 ? 'C' : 'D';
AR.gradeLabel = (g, locked) => locked ? L('Avoid (locked)', 'নেবেন না (লক)') : ({A:L('Excellent', 'চমৎকার'), B:L('Good', 'ভালো'), C:L('Fair', 'মোটামুটি'), D:L('Poor', 'দুর্বল')})[g];
AR.WEIGHTS = {cpu:30, battery:20, storage:15, ram:15, tests:20};
AR.CAT_LABEL = k => ({cpu:L('Processor', 'প্রসেসর'), battery:L('Battery', 'ব্যাটারি'), storage:L('Storage', 'স্টোরেজ'), ram:L('RAM', 'র‍্যাম'), tests:L('Tests', 'টেস্ট')})[k];
AR.scores = function (c, state, flags) {
  const st = state || {};
  const parts = {cpu:AR.cpuScore(c), battery:AR.batteryScore(c), storage:AR.storageScore(c, AR.diskSpeed(c)), ram:AR.ramScore(c), tests:AR.testsSummary(st.tests, c).score};
  let wsum = 0, ssum = 0;
  Object.keys(AR.WEIGHTS).forEach(k => { if (parts[k] != null) { wsum += AR.WEIGHTS[k]; ssum += AR.WEIGHTS[k] * parts[k]; } });
  const base = wsum ? ssum / wsum : 0;
  const counts = arr(flags).filter(f => !(f[2] && f[2].noScore));   // e.g. a temperature reading that may be wrong
  const nStop = counts.filter(f => f[0] === 'stop').length, nWarn = counts.filter(f => f[0] === 'warn').length;
  const penalty = Math.min(60, nStop * 20 + nWarn * 4);
  let overall = Math.round(clamp(base - penalty, 0, 100));
  if (c.locked) overall = Math.min(overall, 20);
  const grade = AR.GRADE(overall);
  const price = +AR.toAscii((st.claims || {}).cPrice) || 0;
  const value = price > 0 ? Math.round(overall / (price / 10000) * 10) / 10 : null; // points per 10,000 Tk
  return {parts, base:Math.round(base), penalty, nStop, nWarn, nWarnAll:arr(flags).filter(f => f[0] === 'warn').length, overall, grade, locked:c.locked, label:AR.gradeLabel(grade, c.locked), price, value};
};

/* =====================================================================
   v4.0 Pro licence
   - Everything is free until AR.PRO_FREE_UNTIL. After that the Pro features
     (battery details, year made, 10-minute stress test, comparison, print/PDF)
     need a code bought on arsolutionbd.com (100 Tk, lifetime, one person).
   - Code: 12 characters, e.g. LS7K-9QPM-4XWT. It is activated ONCE with internet:
     the scanner sends {code, device} to arsolutionbd.com, the website checks it,
     counts activations (locks shared codes) and returns a licence signed with
     A&R's private key (ECDSA P-256 / SHA-256). The licence is bound to this
     pendrive (volume serial) and kept in Data\license.json — after that no
     internet is needed. Formatting the pendrive = enter the same code again.
   - This file only VERIFIES the signature with the public key below; it cannot
     create licences. Signed text: "LSPRO1|code|holder|device|issued".
   - "Today" comes from the scanner (never earlier than the newest saved file),
     so turning the clock back does not extend the free period.
   ===================================================================== */
AR.APP_VERSION = '4.3';
AR.PRO_FREE_UNTIL = '2027-09-10';
AR.SITE = 'https://arsolutionbd.com';
AR.BUY_URL = AR.SITE + '/lapscope/buy';
AR.CODE_URL = AR.SITE + '/lapscope/code';
AR.LIC_PUB = {"kty": "EC", "crv": "P-256", "x": "fZx8H2hAglpXZWs6eJH8SK7Cmedw1bNCegBScMa4Aug", "y": "ws2vUofsK4TLzQe-DraEqK0QFrJuaz3Lu74DtO1HC3c"};
AR.PRO = {state:'free', holder:'', code:'', why:'', today:''};
AR.isPro = () => AR.PRO.state === 'pro' || AR.PRO.state === 'trial';
AR.fmtDate = function (iso) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(iso || '')); if (!m) return String(iso || '');
  return L(`${+m[3]} ${AR.MONTHS()[+m[2] - 1]} ${m[1]}`, `${bnD(+m[3])} ${AR.MONTHS()[+m[2] - 1]} ${bnD(m[1])}`);
};
AR.normCode = function (s) {
  const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return c.length === 12 ? c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8) : '';
};
AR.licPayload = l => ['LSPRO1', l.code, l.holder, l.device, l.issued].join('|');
const b64uBytes = function (t) {
  const s = String(t || '').replace(/-/g, '+').replace(/_/g, '/'), pad = s.length % 4 ? '='.repeat(4 - s.length % 4) : '';
  const bin = atob(s + pad), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
// → {ok:true} or {ok:false, why:'shape'|'device'|'sig'|'nocrypto'}
AR.verifyLicense = async function (lic, device) {
  if (!lic || typeof lic !== 'object' || lic.v !== 1 || !AR.normCode(lic.code) || typeof lic.holder !== 'string' || typeof lic.device !== 'string' || typeof lic.issued !== 'string' || typeof lic.sig !== 'string') return {ok:false, why:'shape'};
  if (!device || String(lic.device).toUpperCase() !== String(device).toUpperCase()) return {ok:false, why:'device'};
  const cs = G.crypto && G.crypto.subtle; if (!cs) return {ok:false, why:'nocrypto'};
  try {
    const key = await cs.importKey('jwk', AR.LIC_PUB, {name:'ECDSA', namedCurve:'P-256'}, false, ['verify']);
    const ok = await cs.verify({name:'ECDSA', hash:'SHA-256'}, key, b64uBytes(lic.sig), new TextEncoder().encode(AR.licPayload(lic)));
    return ok ? {ok:true} : {ok:false, why:'sig'};
  } catch (e) { return {ok:false, why:'sig'}; }
};
// first, synchronous guess (trial or free) so the page can draw at once
AR.proSync = function (today) {
  const t = /^\d{4}-\d\d-\d\d$/.test(String(today || '')) ? today : new Date().toISOString().slice(0, 10);
  AR.PRO.today = t; AR.PRO.state = t <= AR.PRO_FREE_UNTIL ? 'trial' : 'free';
  return AR.PRO;
};
// then the signed licence (if any) is checked; resolves to true when the state changed
AR.licenseInit = async function (o) {
  const before = AR.PRO.state;
  AR.proSync(o.today);
  AR.PRO.locked = !!o.locked; AR.PRO.device = o.device || ''; AR.PRO.why = '';
  if (o.lic) {
    const v = await AR.verifyLicense(o.lic, o.device);
    if (v.ok) { AR.PRO.state = 'pro'; AR.PRO.holder = o.lic.holder; AR.PRO.code = o.lic.code; }
    else AR.PRO.why = v.why;
  }
  return AR.PRO.state !== before;
};
// small "PRO" chip next to Pro features (shown while they are open: free period or bought)
AR.proBadge = function () {
  const t = AR.PRO.state === 'trial' ? L(`Pro feature — free for everyone until ${AR.fmtDate(AR.PRO_FREE_UNTIL)}`, `Pro ফিচার — ${AR.fmtDate(AR.PRO_FREE_UNTIL)} পর্যন্ত সবার জন্য ফ্রি`) : L('Pro feature', 'Pro ফিচার');
  return `<span class="probadge" title="${t}">PRO</span>`;
};
// what a locked Pro feature shows instead (the button opens the Pro window)
AR.proLock = function (what) {
  return `<div class="prolock">🔒 <b>${what}</b> — ${L('Pro feature', 'Pro ফিচার')}<br><button class="proOpen">${L('⭐ Unlock Pro (100 Tk, lifetime)', '⭐ Pro চালু করুন (১০০ টাকা, সারাজীবন)')}</button></div>`;
};

// the Pro window (both pages). o = {server, token, onChange}
AR.openPro = function (o) {
  let m = document.getElementById('proModal');
  if (!m) {
    m = document.createElement('div'); m.className = 'modal'; m.id = 'proModal';
    m.innerHTML = '<div class="box" id="proBox"></div>';
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('on'); });
  }
  const P = AR.PRO, box = m.querySelector('#proBox'), until = AR.fmtDate(AR.PRO_FREE_UNTIL);
  const status = P.state === 'pro' ? `<div class="pstat ok">✔ ${L('Pro is active on this pendrive', 'এই পেনড্রাইভে Pro চালু আছে')}<br><span>${L('Licensed to', 'লাইসেন্স')}: ${esc(P.holder)} · ${esc(P.code)}</span></div>`
    : P.locked ? `<div class="pstat bad">⚠ ${L('This code was locked because it was used by more than one person or shared online. Email us if this is a mistake.', 'কোডটি লক করা হয়েছে, কারণ একাধিক মানুষ ব্যবহার করেছে বা অনলাইনে প্রকাশ হয়েছে। ভুল হলে আমাদের ইমেইল করুন।')}</div>`
    : P.state === 'trial' ? `<div class="pstat info">🎁 ${L(`All Pro features are free for everyone until <b>${until}</b>. After that a 100 Tk code keeps them on.`, `<b>${until}</b> পর্যন্ত সব Pro ফিচার সবার জন্য ফ্রি। এর পরে চালু রাখতে ১০০ টাকার কোড লাগবে।`)}</div>`
    : `<div class="pstat warn">🔒 ${L(`The free period ended on ${until}. Enter a code to unlock Pro.`, `ফ্রি সময় ${until}-এ শেষ হয়েছে। Pro চালু করতে কোড দিন।`)}</div>`;
  const why = P.why === 'device' ? `<p class="muted">${L('The saved licence belongs to another pendrive (or this one was formatted). Enter your code again.', 'সেভ করা লাইসেন্স অন্য পেনড্রাইভের (বা এটি ফরম্যাট করা হয়েছে)। কোডটি আবার বসান।')}</p>` : '';
  const list = [L('🔋 Full battery details: maker, manufacture date, original or replaced', '🔋 ব্যাটারির পুরো তথ্য: কোম্পানি, তৈরির তারিখ, আসল না বদলানো'),
    L('📅 Year the laptop was made', '📅 ল্যাপটপ কত সালে তৈরি'), L('🔥 10-minute CPU stress test', '🔥 ১০ মিনিটের প্রসেসর স্ট্রেস টেস্ট'),
    L('📊 Side-by-side comparison with graphs', '📊 কয়েকটা ল্যাপটপের পাশাপাশি তুলনা (গ্রাফসহ)'), L('🖨 Print / save report as PDF', '🖨 রিপোর্ট প্রিন্ট / PDF')];
  const form = P.state === 'pro' ? '' : (o.server
    ? `<label class="plabel">${L('Activation code (12 characters)', 'অ্যাক্টিভেশন কোড (১২ অক্ষর)')}</label>
       <div class="prow"><input id="proCode" maxlength="14" placeholder="LS7K-9QPM-4XWT" autocomplete="off" spellcheck="false"><button id="proGo">${L('Activate', 'চালু করুন')}</button></div>
       <div class="muted">${L('Internet is needed once, only now. After that Pro works offline on any laptop.', 'শুধু এখন একবার ইন্টারনেট লাগবে। এরপর যেকোনো ল্যাপটপে ইন্টারনেট ছাড়াই চলবে।')}</div>
       <div id="proMsg"></div>`
    : `<p class="muted">${L('To activate, open LapScope from the pendrive (1 - Check Laptop.bat) on a computer with internet.', 'চালু করতে ইন্টারনেট আছে এমন কম্পিউটারে পেনড্রাইভ থেকে LapScope (1 - Check Laptop.bat) চালান।')}</p>`);
  box.innerHTML = `<h3 style="margin-top:0">⭐ A&amp;R LapScope Pro</h3>${status}${why}
    <ul class="plist">${list.map(x => `<li>${x}</li>`).join('')}</ul>
    <p style="margin:6px 0"><b>${L('100 Tk · lifetime · for one person', '১০০ টাকা · সারাজীবন · একজনের জন্য')}</b></p>
    ${form}
    <p class="plinks"><a href="${AR.BUY_URL}" target="_blank" rel="noopener">🛒 ${L('Buy a code (bKash)', 'কোড কিনুন (বিকাশ)')}</a> · <a href="${AR.CODE_URL}" target="_blank" rel="noopener">${L('Lost your code?', 'কোড হারিয়েছেন?')}</a> · <a href="${AR.SITE}" target="_blank" rel="noopener">arsolutionbd.com</a></p>
    ${P.device ? `<p class="muted">${L('Pendrive ID', 'পেনড্রাইভ আইডি')}: <b>${esc(P.device)}</b></p>` : ''}
    <button class="ghost" id="proClose">${L('Close', 'বন্ধ')}</button>`;
  m.classList.add('on');
  box.querySelector('#proClose').onclick = () => m.classList.remove('on');
  const go = box.querySelector('#proGo');
  if (go) {
    const inp = box.querySelector('#proCode'), msg = box.querySelector('#proMsg');
    const say = (cls, t) => { msg.className = 'pstat ' + cls; msg.innerHTML = t; };
    inp.oninput = () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); inp.value = c.replace(/(.{4})(?=.)/g, '$1-'); };
    inp.onkeydown = e => { if (e.key === 'Enter') go.click(); };
    go.onclick = async () => {
      const code = AR.normCode(inp.value);
      if (!code) { say('warn', L('Please enter the 12-character code from your email or SMS.', 'ইমেইল বা SMS-এ পাওয়া ১২ অক্ষরের কোডটি দিন।')); return; }
      go.disabled = true; say('info', L('Checking with arsolutionbd.com …', 'arsolutionbd.com-এ যাচাই হচ্ছে …'));
      let j = null;
      try { const r = await fetch('/api/license/activate', {method:'POST', headers:{'X-AR-Token':o.token, 'Content-Type':'application/json'}, body:JSON.stringify({code})}); j = await r.json(); } catch (e) { j = {ok:false, error:'network'}; }
      go.disabled = false;
      const ERR = {format:L('Please enter the 12-character code.', '১২ অক্ষরের কোডটি দিন।'),
        invalid:L('This code is not valid. Check it and try again.', 'কোডটি সঠিক নয়। আবার দেখে বসান।'),
        locked:L('This code is locked (used by more than one person or shared online).', 'কোডটি লক করা (একাধিক মানুষ ব্যবহার করেছে বা অনলাইনে প্রকাশ হয়েছে)।'),
        limit:L('This code was moved to a new pendrive too many times. Try again after 30 days.', 'এই কোড অনেকবার নতুন পেনড্রাইভে নেওয়া হয়েছে। ৩০ দিন পরে আবার চেষ্টা করুন।'),
        network:L('No internet (or the website is not reachable). Connect to the internet once and try again.', 'ইন্টারনেট পাওয়া যায়নি (বা ওয়েবসাইটে যাওয়া যাচ্ছে না)। একবার ইন্টারনেটে যুক্ত হয়ে আবার চেষ্টা করুন।')};
      if (!j || !j.ok) { say('bad', ERR[j && j.error] || ERR.invalid); return; }
      await AR.licenseInit({today:P.today, device:P.device, lic:j.license, locked:false});
      if (AR.PRO.state !== 'pro') { say('bad', L('The website answer could not be verified. Please contact us.', 'ওয়েবসাইটের উত্তর যাচাই করা যায়নি। আমাদের সাথে যোগাযোগ করুন।')); return; }
      if (o.onChange) o.onChange();
      AR.openPro(o);
    };
  }
};

/* one call that does everything for a saved laptop entry */
AR.analyze = function (hw, state) {
  const c = AR.ctx(hw); c.tests = () => (state || {}).tests;
  const claims = AR.checkClaims(c, (state || {}).claims);
  const flags = AR.flags(c, claims, state);
  const sc = AR.scores(c, state, flags);
  return {c, claims, flags, sc, tests:AR.testsSummary((state || {}).tests, c)};
};

/* ---------------- v4.1 RAM / SSD tests ---------------- */
// SSD usage history read from the drive itself (Windows storage reliability counters)
AR.diskHistory = function (x) {
  const rows = [], has = v => v != null && v !== '' && isFinite(+v);
  if (has(x.powerOnHours)) { const h = +x.powerOnHours; rows.push({k:L('Used for', 'ব্যবহার হয়েছে'), v:L(`${h.toLocaleString('en')} hours (≈ ${Math.round(h / 24)} days on)`, `${bnD(h)} ঘণ্টা (≈ ${bnD(Math.round(h / 24))} দিন চালু)`), cls:h > 20000 ? 'warn' : 'ok'}); }
  const pc = has(x.powerCycles) ? +x.powerCycles : has(x.startStop) ? +x.startStop : null;
  if (pc != null) rows.push({k:L('Switched on', 'চালু করা হয়েছে'), v:L(`${pc.toLocaleString('en')} times`, `${bnD(pc)} বার`), cls:'ok'});
  if (!AR.isHdd(x) && has(x.wear) && +x.wear >= 0 && +x.wear <= 100) { const w = +x.wear; rows.push({k:L('Life used', 'আয়ু খরচ'), v:L(`${w}% (health ${100 - w}%)`, `${bnD(w)}% (হেলথ ${bnD(100 - w)}%)`), cls:w >= 50 ? 'bad' : w >= 20 ? 'warn' : 'ok'}); }
  if (has(x.readErr) || has(x.writeErr) || has(x.readErrUnc) || has(x.writeErrUnc)) {
    const e = AR.diskErrors(x);
    rows.push({k:L('Read/write errors', 'রিড/রাইট এরর'), v:e.unc ? L(`${e.unc} not corrected`, `${bnD(e.unc)}টা ঠিক হয়নি`) : e.unk ? num(e.unk) : e.cor ? L(`none (${e.cor} corrected by the drive)`, `নেই (${bnD(e.cor)}টা ড্রাইভ নিজে ঠিক করেছে)`) : L('none', 'নেই'), cls:e.unc ? 'bad' : e.unk ? 'warn' : 'ok'});
  }
  if (has(x.tempC) && +x.tempC > 0) rows.push({k:L('Temperature', 'তাপমাত্রা'), v:num(x.tempC) + '°C' + (has(x.tempMaxC) && +x.tempMaxC > 0 ? L(` (highest ever ${x.tempMaxC}°C)`, ` (সর্বোচ্চ ${bnD(x.tempMaxC)}°C)`) : ''), cls:+x.tempC >= 70 ? 'warn' : 'ok'});
  return rows;
};
// quick RAM test (browser) result
AR.ramVerdict = function (r) {
  if (!r) return null;
  const bad = +r.errors > 0, gb = (+r.mb / 1024).toFixed(1).replace(/\.0$/, '');
  return {cls:bad ? 'bad' : 'ok', score:bad ? 0 : 1,
    en:(bad ? '✖ ' : '✔ ') + `${gb} GB checked ${r.passes}×, ${bad ? r.errors + ' errors!' : 'no errors'} · ${r.gbps} GB/s`,
    bn:(bad ? '✖ ' : '✔ ') + `${bnD(gb)} GB ${bnD(r.passes)} বার পরীক্ষা, ${bad ? bnD(r.errors) + 'টা এরর!' : 'কোনো এরর নেই'} · ${bnD(r.gbps)} GB/s`};
};
// SSD stress result: r = {mb, w:[MB/s per 64 MB], r:[...], bad, cached}
AR.diskVerdict = function (r, hdd) {
  if (!r || !arr(r.w).length) return null;
  const w = arr(r.w).map(Number), avg = Math.round(w.reduce((a, b) => a + b, 0) / w.length);
  const sm = w.map((v, i) => { const s = w.slice(Math.max(0, i - 1), i + 2); return s.reduce((a, b) => a + b, 0) / s.length; });
  const low = Math.round(Math.min(...sm)), mb = w.length * 64, rd = arr(r.r).map(Number), rAvg = rd.length ? Math.round(rd.reduce((a, b) => a + b, 0) / rd.length) : null;
  const lim = hdd ? {ok:40, bad:10} : {ok:100, bad:25};
  const bad = +r.bad > 0, cls = bad || low < lim.bad ? 'bad' : low < lim.ok ? 'warn' : 'ok';
  const score = bad ? 0 : cls === 'bad' ? 0.3 : cls === 'warn' ? 0.6 : 1, sym = {ok:'✔ ', warn:'⚠ ', bad:'✖ '}[cls];
  const chk = !rd.length ? null : bad ? L(`${r.bad} part(s) read back WRONG`, `${bnD(r.bad)}টা অংশ ভুল ফেরত এসেছে`) : L('every byte read back correctly', 'সব ডেটা ঠিকঠাক ফেরত এসেছে');
  return {cls, score, avg, low, mb, rAvg, lim, bad,
    en:sym + `${mb} MB written, average ${avg} MB/s, lowest ${low} MB/s` + (chk ? ' · ' + chk : ''),
    bn:sym + `${bnD(mb)} MB লেখা, গড় ${bnD(avg)} MB/s, সর্বনিম্ন ${bnD(low)} MB/s` + (chk ? ' · ' + chk : '')};
};

AR.APP_URL = AR.SITE + '/lapscope';
const dn = n => BN ? bnD(n) : String(n);
const plain = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
// short summary of one machine; compact = no emoji / issue names (fits a QR code); compact 2 = also no CPU/RAM/storage lines
AR.shareText = function (c, an, compact) {
  const k = AR.keySpecs(c), sc = an && an.sc, flags = an ? arr(an.flags) : [];
  const nStop = flags.filter(f => f[0] === 'stop').length, nWarn = flags.filter(f => f[0] === 'warn').length;
  const e = (x) => compact ? '' : x + ' ', out = [];
  const yr = AR.isPro() && k.made && k.made.year ? ` (~${dn(k.made.year)})` : '';
  out.push(e('💻') + k.model + yr);
  if (sc) {
    const v = sc.locked || nStop ? L('serious problem found', 'গুরুতর সমস্যা আছে') : nWarn ? L(`${nWarn} thing${nWarn === 1 ? '' : 's'} to check`, `${bnD(nWarn)}টা জিনিস দেখতে হবে`) : L('no problems found', 'কোনো সমস্যা পাওয়া যায়নি');
    out.push(e('⭐') + L(`Score ${sc.overall}/100, grade ${sc.grade}`, `স্কোর ${bnD(sc.overall)}/১০০, গ্রেড ${sc.grade}`) + ' — ' + v);
  }
  const b = compact ? '' : '• ';
  const mini = compact === 2;
  if (k.cpu && !mini) out.push(b + L('Processor', 'প্রসেসর') + ': ' + k.cpu);
  if (k.ramGB && !mini) out.push(b + L('RAM', 'র‍্যাম') + ': ' + dn(k.ramGB) + ' GB' + (k.ramType ? ' ' + k.ramType : ''));
  const d = k.disk;
  if (d && !mini) out.push(b + L('Storage', 'স্টোরেজ') + ': ' + dn(d.sizeGB) + ' GB ' + d.type + (d.healthPct != null ? L(` (health ${d.healthPct}%)`, ` (হেলথ ${bnD(d.healthPct)}%)`) : ''));
  if (k.noBattery) out.push(b + L('Battery: none', 'ব্যাটারি: নেই'));
  else if (k.batt != null) out.push(b + L(`Battery health: ${k.batt}%`, `ব্যাটারি হেলথ: ${bnD(k.batt)}%`));
  out.push(b + L('Locks', 'লক') + ': ' + (sc && sc.locked ? L('LOCKED!', 'লক আছে!') : c.biosOpen ? L('none', 'নেই') : L('none found (check BIOS)', 'পাওয়া যায়নি (BIOS দেখুন)')));
  if (!compact) {
    const top = flags.filter(f => f[0] !== 'info').slice(0, 3).map(f => { const m = /<b>(.*?)<\/b>/.exec(f[1]); return plain(m ? m[1] : f[1]).replace(/[:：।]\s*$/, '').slice(0, 60); }).filter(Boolean);
    if (top.length) out.push(b + L('Check', 'দেখুন') + ': ' + top.join('; '));
    const t = an && an.ts;
    if (t && t.run) out.push(b + L(`Tests: ${t.run} done, ${t.passed} passed`, `টেস্ট: ${bnD(t.run)}টা করা, ${bnD(t.passed)}টা পাস`));
  }
  out.push('');
  out.push(compact ? 'A&R LapScope A–Z' : L('Checked with A&R LapScope A–Z — free Laptop & PC Health Check', 'A&R LapScope A–Z দিয়ে পরীক্ষা — ফ্রি ল্যাপটপ ও পিসি স্বাস্থ্য পরীক্ষা'));
  out.push(AR.APP_URL.replace(/^https:\/\//, ''));
  return out.join('\n');
};
AR.appShareText = () => L('Free tool to check any laptop or PC from a pendrive — battery, SSD, RAM, locks, score. A&R LapScope A–Z: ', 'পেনড্রাইভ থেকে যেকোনো ল্যাপটপ বা পিসি পরীক্ষার ফ্রি টুল — ব্যাটারি, SSD, র‍্যাম, লক, স্কোর। A&R LapScope A–Z: ') + AR.APP_URL;
AR.waUrl = text => 'https://wa.me/?text=' + encodeURIComponent(text);
// QR code as SVG (offline). Long content falls back from a wa.me link to plain text.
AR.qrSvg = function (data, ecl) {
  if (typeof qrcode !== 'function') return null;
  try {
    const q = qrcode(0, ecl || 'M'); q.addData(data, 'Byte'); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let x = 0; x < n; x++) if (q.isDark(r, x)) d += `M${x + 4},${r + 4}h1v1h-1z`;
    const px = (n + 8) * Math.max(3, Math.min(6, Math.floor(330 / (n + 8))));
    return {n, px, svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`};
  } catch (e) { return null; }
};
// texts = shortest-last list; a wa.me link is used while it stays easy for a phone to read (≤ ~89 modules)
AR.qrForSummary = function (texts) {
  texts = [].concat(texts).filter(Boolean);
  for (const t of texts) { const url = AR.waUrl(t); if (url.length <= 700) { const q = AR.qrSvg(url, 'L'); if (q) return Object.assign(q, {mode:'wa'}); } }
  const q = AR.qrSvg(texts[0], 'L'); return q ? Object.assign(q, {mode:'text'}) : null;
};
AR.copyText = async function (t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  try { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; }
};
// the share window: o = {text, qrText}
AR.openShare = function (o) {
  let m = document.getElementById('shareModal');
  if (!m) {
    m = document.createElement('div'); m.className = 'modal'; m.id = 'shareModal';
    m.innerHTML = '<div class="box" id="shareBox"></div>';
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('on'); });
  }
  const box = m.querySelector('#shareBox');
  const q1 = o.qrText ? AR.qrForSummary(o.qrText) : null, q2 = AR.qrSvg(AR.APP_URL, 'M');
  const qcell = (q, title, note, big) => q ? `<figure class="qrcell${big ? ' big' : ''}"><div class="qrimg">${q.svg}</div><figcaption><b>${title}</b><span>${note}</span></figcaption></figure>` : '';
  box.innerHTML = `<h3>📤 ${L('Share', 'শেয়ার')}</h3>
    <div class="sharebtns">
      ${o.text ? `<a class="sbtn wa" id="shWa" href="${esc(AR.waUrl(o.text))}" target="_blank" rel="noopener">🟢 ${L('Send summary on WhatsApp', 'হোয়াটসঅ্যাপে সারাংশ পাঠান')}</a>
      <button class="sbtn" id="shCopy">📋 ${L('Copy summary', 'সারাংশ কপি')}</button>` : ''}
      <button class="sbtn" id="shApp">🔗 ${L('Share the app', 'অ্যাপটি শেয়ার করুন')}</button>
    </div>
    <p class="muted" id="shMsg"></p>
    <div class="qrrow">
      ${qcell(q1, L('Scan with your phone', 'ফোন দিয়ে স্ক্যান করুন'), q1 && q1.mode === 'wa' ? L('Opens WhatsApp with the summary — no internet needed on this computer', 'হোয়াটসঅ্যাপে সারাংশ খুলবে — এই কম্পিউটারে ইন্টারনেট লাগবে না') : L('Shows the summary text on the phone — copy and send it', 'ফোনে সারাংশ লেখা দেখাবে — কপি করে পাঠান'), true)}
      ${qcell(q2, L('Get LapScope', 'LapScope ডাউনলোড'), AR.APP_URL.replace(/^https:\/\//, ''))}
    </div>
    ${o.text ? `<details class="shprev"><summary>${L('See the summary text', 'সারাংশের লেখা দেখুন')}</summary><pre>${esc(o.text)}</pre></details>` : ''}
    <p style="text-align:right;margin:10px 0 0"><button class="ghost" id="shClose">${L('Close', 'বন্ধ')}</button></p>`;
  const msg = t => { box.querySelector('#shMsg').textContent = t; };
  box.querySelector('#shClose').onclick = () => m.classList.remove('on');
  const c = box.querySelector('#shCopy'); if (c) c.onclick = async () => msg(await AR.copyText(o.text) ? L('✔ Copied — paste it anywhere (WhatsApp, Messenger, SMS).', '✔ কপি হয়েছে — যেকোনো জায়গায় পেস্ট করুন (হোয়াটসঅ্যাপ, মেসেঞ্জার, SMS)।') : L('Could not copy. Select the text below and copy it.', 'কপি হয়নি। নিচের লেখা সিলেক্ট করে কপি করুন।'));
  box.querySelector('#shApp').onclick = async () => {
    const t = AR.appShareText();
    if (navigator.share) { try { await navigator.share({title:'A&R LapScope A–Z', text:t}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    window.open(AR.waUrl(t), '_blank', 'noopener');
    msg((await AR.copyText(t)) ? L('✔ The download link is also copied.', '✔ ডাউনলোড লিংকও কপি হয়েছে।') : '');
  };
  m.classList.add('on');
};

/* ---------------- v4.2 automatic-update notice ----------------
   The work is done by the scanner (checker.ps1, "Automatic update"): the page only asks the
   local service how far it is. ready = downloaded, installs itself when LapScope closes;
   notify = could not be installed by itself (e.g. write-protected pendrive) -> button. */
AR.DOWNLOAD_URL = 'https://github.com/anwarkus100-art/lapscope/raw/main/download/LapScope-latest.zip';
AR.showUpdate = function (u) {
  const main = document.querySelector('main'); if (!main) return;
  let el = document.getElementById('updateBar');
  if (!u || !/^\d{1,4}(\.\d{1,4}){1,3}$/.test(u.version || '') || !/^(ready|notify)$/.test(u.state)) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'updateBar'; el.className = 'noprint'; el.setAttribute('role', 'status'); main.prepend(el); }
  const v = u.version, ready = u.state === 'ready';
  el.innerHTML = `<div class="ut"><b>${ready ? L(`Version ${v} is downloaded`, `নতুন ভার্সন ${bnD(v)} নামানো হয়েছে`) : L(`New version ${v} is out`, `নতুন ভার্সন ${bnD(v)} এসেছে`)}</b><span>${ready
    ? L('It installs itself when LapScope closes. Your saved laptops and licence stay as they are.', 'LapScope বন্ধ হলে নিজে থেকেই বসে যাবে। সেভ করা ল্যাপটপ আর লাইসেন্স আগের মতোই থাকবে।')
    : L('It could not be installed by itself. Download it, then copy the old "Data" folder into the new "LapScope" folder.', 'নিজে থেকে বসানো যায়নি। ডাউনলোড করে পুরোনো "Data" ফোল্ডারটা নতুন "LapScope" ফোল্ডারে কপি করুন।')}</span></div>`
    + (ready ? '' : `<a href="${AR.DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">${L('Download', 'ডাউনলোড করুন')}</a>`);
};
AR.updateInit = function (o) {
  if (!o || !o.server) return;
  let run = 0;
  const ask = async function (n, waits) {
    if (n !== run) return;
    let u = null;
    try { const r = await fetch('/api/update/status', {method:'POST', headers:{'X-AR-Token':o.token}}); u = r.ok ? await r.json() : null; } catch (e) { return; }
    AR.showUpdate(u);
    if (u && u.state === 'wait' && waits.length) setTimeout(() => ask(n, waits.slice(1)), waits[0] * 1000);
  };
  const start = () => ask(++run, [3, 7, 15, 30, 60, 120]);
  window.addEventListener('online', start);   // internet came back: the scanner checks within seconds
  start();
};

G.AR = AR;
})(window);
