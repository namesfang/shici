import type { RequestHandler } from './$types';
import { getSessionUser } from '#lib/server/auth.js';
import { DEFAULT_UPLOAD_ACCEPT } from '#lib/components/ui/upload/upload.js';
import {
	UploadValidationError,
	normalizeFolder,
	parseAcceptField,
	uploadToOss
} from '#lib/components/ui/upload/oss.server.js';

/** 上传文件到阿里云 OSS（服务端中转，避免暴露 AccessKey，也无需配置 Bucket CORS） */
export const POST: RequestHandler = async ({ request, cookies }) => {
	const user = await getSessionUser(cookies);
	if (!user) {
		return Response.json({ message: '请先登录后再上传文件' }, { status: 401 });
	}

	const contentType = request.headers.get('content-type') ?? '';
	if (!contentType.includes('multipart/form-data')) {
		return Response.json({ message: '请求必须是 multipart/form-data' }, { status: 415 });
	}

	try {
		const formData = await request.formData();
		const file = formData.get('file');
		if (!(file instanceof File)) {
			return Response.json({ message: '缺少 file 文件字段' }, { status: 400 });
		}

		const accept = parseAcceptField(formData.get('accept')) ?? [...DEFAULT_UPLOAD_ACCEPT];
		const folderRaw = formData.get('folder');
		const folder = normalizeFolder(typeof folderRaw === 'string' ? folderRaw : undefined);
		const maxSizeRaw = Number(formData.get('maxSize'));
		const maxSize = Number.isFinite(maxSizeRaw) && maxSizeRaw > 0 ? maxSizeRaw : undefined;

		const result = await uploadToOss(file, { accept, folder, maxSize });
		return Response.json(result, {
			status: 201,
			headers: { 'cache-control': 'no-store' }
		});
	} catch (err) {
		if (err instanceof UploadValidationError) {
			return Response.json({ message: err.message }, { status: 400 });
		}

		const message = err instanceof Error ? err.message : '上传失败';
		const isConfigError = message.startsWith('缺少阿里云 OSS 配置');
		console.error('[api/upload] upload failed:', message);
		return Response.json({ message }, { status: isConfigError ? 503 : 502 });
	}
};
