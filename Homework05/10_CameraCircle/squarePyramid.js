/*-----------------------------------------------------------------------------
class SquarePyramid

1) Vertex positions
    A squared pyramid has 5 faces: 1 bottom (rectangle) + 4 side (triangle)
    bottom face has 4 vertices, each side face has 3 vertices
    Total vertices = 4 + 3*4 = 16 (duplicated for flat shading)
    So, vertices need 48 floats (16 * 3) in the vertices array

2) Vertex layout
        v4 (apex: 0, 1, 0)
       /| \
      / |  \
    v1------v0
    |   |   |
    v2------v3

    v0: ( 0.5, 0,  0.5)  front-right
    v1: (-0.5, 0,  0.5)  front-left
    v2: (-0.5, 0, -0.5)  back-left
    v3: ( 0.5, 0, -0.5)  back-right
    v4: ( 0,   1,  0  )  apex (top)

3) Faces and triangle winding (CCW from outside)
    bottom: (v0,v1,v2), (v2,v3,v0)   normal: (0,-1,0)
    front:  (v1,v0,v4)               normal: (0, 0.4472, 0.8944)
    right:  (v0,v3,v4)               normal: (0.8944, 0.4472, 0)
    back:   (v3,v2,v4)               normal: (0, 0.4472,-0.8944)
    left:   (v2,v1,v4)               normal: (-0.8944, 0.4472, 0)

4) Vertex colors (flat shading, per face)
    bottom: blue (0,0,1,1)
    front:  red (1,0,0,1)
    right:  yellow (1,1,0,1)
    back:   magenta (1,0,1,1)
    left:   cyan (0,1,1,1)

5) Parameters:
    gl: WebGL2RenderingContext
    options.color: optional array of 4 floats to override all vertex colors

6) Vertex shader locations: 0=position(vec3), 1=normal(vec3),
                            2=color(vec4), 3=texCoord(vec2)
-----------------------------------------------------------------------------*/

export class SquarePyramid {
    constructor(gl, options = {}) {
        this.gl = gl;

        // VAO, VBO, EBO 생성
        this.vao = gl.createVertexArray();
        this.vbo = gl.createBuffer();
        this.ebo = gl.createBuffer();

        // side face normal 계산에 쓰이는 값
        // cross product 결과 (0, 0.5, 1) 등의 magnitude = sqrt(1.25)
        const len = Math.sqrt(1.25);
        const ny = 0.5 / len;  // ~0.4472
        const nxz = 1.0 / len; // ~0.8944

        // vertex position 데이터 (총 16개 vertex)
        this.vertices = new Float32Array([
            // bottom face (v0, v1, v2, v3) - 4 vertices
             0.5, 0.0,  0.5,   -0.5, 0.0,  0.5,   -0.5, 0.0, -0.5,    0.5, 0.0, -0.5,
            // front face (v1, v0, v4)
            -0.5, 0.0,  0.5,    0.5, 0.0,  0.5,    0.0, 1.0,  0.0,
            // right face (v0, v3, v4)
             0.5, 0.0,  0.5,    0.5, 0.0, -0.5,    0.0, 1.0,  0.0,
            // back face (v3, v2, v4)
             0.5, 0.0, -0.5,   -0.5, 0.0, -0.5,    0.0, 1.0,  0.0,
            // left face (v2, v1, v4)
            -0.5, 0.0, -0.5,   -0.5, 0.0,  0.5,    0.0, 1.0,  0.0
        ]);

        // normal 데이터 (face normal, flat shading)
        this.normals = new Float32Array([
            // bottom face (0, -1, 0)
             0, -1, 0,    0, -1, 0,    0, -1, 0,    0, -1, 0,
            // front face (0, ny, nxz)
             0, ny, nxz,  0, ny, nxz,  0, ny, nxz,
            // right face (nxz, ny, 0)
             nxz, ny, 0,  nxz, ny, 0,  nxz, ny, 0,
            // back face (0, ny, -nxz)
             0, ny, -nxz, 0, ny, -nxz, 0, ny, -nxz,
            // left face (-nxz, ny, 0)
            -nxz, ny, 0, -nxz, ny, 0, -nxz, ny, 0
        ]);

        // color 데이터
        if (options.color) {
            this.colors = new Float32Array(16 * 4);
            for (let i = 0; i < 16 * 4; i += 4) {
                this.colors[i]   = options.color[0];
                this.colors[i+1] = options.color[1];
                this.colors[i+2] = options.color[2];
                this.colors[i+3] = options.color[3];
            }
        }
        else {
            this.colors = new Float32Array([
                // bottom face - blue
                0, 0, 1, 1,   0, 0, 1, 1,   0, 0, 1, 1,   0, 0, 1, 1,
                // front face - red
                1, 0, 0, 1,   1, 0, 0, 1,   1, 0, 0, 1,
                // right face - yellow
                1, 1, 0, 1,   1, 1, 0, 1,   1, 1, 0, 1,
                // back face - magenta
                1, 0, 1, 1,   1, 0, 1, 1,   1, 0, 1, 1,
                // left face - cyan
                0, 1, 1, 1,   0, 1, 1, 1,   0, 1, 1, 1
            ]);
        }

        // texture coordinate 데이터
        this.texCoords = new Float32Array([
            // bottom face
            1, 1,   0, 1,   0, 0,   1, 0,
            // front face
            0, 0,   1, 0,   0.5, 1,
            // right face
            0, 0,   1, 0,   0.5, 1,
            // back face
            0, 0,   1, 0,   0.5, 1,
            // left face
            0, 0,   1, 0,   0.5, 1
        ]);

        // index 데이터 (총 6 triangles = 18 indices)
        this.indices = new Uint16Array([
            // bottom face
            0, 1, 2,   2, 3, 0,
            // front face
            4, 5, 6,
            // right face
            7, 8, 9,
            // back face
            10, 11, 12,
            // left face
            13, 14, 15
        ]);

        this.initBuffers();
    }

    initBuffers() {
        const gl = this.gl;

        // 버퍼 크기 계산
        const vSize = this.vertices.byteLength;
        const nSize = this.normals.byteLength;
        const cSize = this.colors.byteLength;
        const tSize = this.texCoords.byteLength;
        const totalSize = vSize + nSize + cSize + tSize;

        gl.bindVertexArray(this.vao);

        // VBO에 데이터 복사
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.bufferData(gl.ARRAY_BUFFER, totalSize, gl.STATIC_DRAW);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.vertices);
        gl.bufferSubData(gl.ARRAY_BUFFER, vSize, this.normals);
        gl.bufferSubData(gl.ARRAY_BUFFER, vSize + nSize, this.colors);
        gl.bufferSubData(gl.ARRAY_BUFFER, vSize + nSize + cSize, this.texCoords);

        // EBO에 인덱스 데이터 복사
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ebo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indices, gl.STATIC_DRAW);

        // vertex attributes 설정
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);  // position
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, vSize);  // normal
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, vSize + nSize);  // color
        gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, vSize + nSize + cSize);  // texCoord

        // vertex attributes 활성화
        gl.enableVertexAttribArray(0);
        gl.enableVertexAttribArray(1);
        gl.enableVertexAttribArray(2);
        gl.enableVertexAttribArray(3);

        // 바인딩 해제
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        gl.bindVertexArray(null);
    }

    draw(shader) {
        const gl = this.gl;
        shader.use();
        gl.bindVertexArray(this.vao);
        gl.drawElements(gl.TRIANGLES, 18, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(null);
    }

    delete() {
        const gl = this.gl;
        gl.deleteBuffer(this.vbo);
        gl.deleteBuffer(this.ebo);
        gl.deleteVertexArray(this.vao);
    }
}
