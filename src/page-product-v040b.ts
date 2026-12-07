// @ts-nocheck
// product-v040b.html (상품 전시 관리 v0.4-B, 12-07 v0.4 복사본, 시연용): 목록 화면 없이 항상 등록 화면을 연다
// 파라미터 없음 · ?view=new = 새 전시 등록, ?id=N = 그 전시 상세. 등록 = src/display-create-v04b.ts
import { unify } from "./unify";
unify({ isEdit: () => true, edit: () => import("./display-create-v04b"), list: () => {} });
