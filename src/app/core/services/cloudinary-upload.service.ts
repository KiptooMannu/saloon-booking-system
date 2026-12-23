import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  bytes: number;
  format: string;
}

@Injectable({ providedIn: 'root' })
export class CloudinaryUploadService {
  private readonly http = inject(HttpClient);

  async uploadMany(files: File[], folder = environment.cloudinaryUploadFolder): Promise<CloudinaryUploadResult[]> {
    const signature = await firstValueFrom(
      this.http.post<UploadSignature>(`${environment.apiBaseUrl}/uploads/cloudinary/signature`, { folder }),
    );

    const workerCount = Math.min(4, files.length);
    if (workerCount === 0) return [];

    const results = new Array<CloudinaryUploadResult>(files.length);
    let nextIndex = 0;
    const workers = Array.from({ length: workerCount }, async () => {
      while (nextIndex < files.length) {
        const index = nextIndex++;
        results[index] = await this.uploadFile(files[index], signature);
      }
    });
    await Promise.all(workers);
    return results;
  }

  private async uploadFile(file: File, signature: UploadSignature): Promise<CloudinaryUploadResult> {
    const form = new FormData();
    form.append('file', file);
    form.append('api_key', signature.apiKey);
    form.append('timestamp', String(signature.timestamp));
    form.append('folder', signature.folder);
    form.append('signature', signature.signature);
    return firstValueFrom(
      this.http.post<CloudinaryUploadResult>(
        `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`,
        form,
      ),
    );
  }
}
